import { broadcastCompletedDonation } from "@/lib/broadcast-donation";
import { prisma } from "@/lib/prisma";
import { roundMoney } from "@/lib/tiers";
import { randomBytes } from "crypto";

export type ProcessPaymentResult =
  | { ok: true; status: "COMPLETED"; gatewayTransactionId: string }
  | {
      ok: true;
      status: "PENDING";
      gatewayTransactionId: string;
      instapayReference: string;
    }
  | { ok: false; status: "FAILED"; error: string };

/**
 * Mock payment gateway processor.
 * PAYMOB / FAWRY: simulated success → COMPLETED
 * INSTAPAY: returns reference; stays PENDING until admin confirms
 */
export async function processPayment(
  donationId: string,
  options?: { forceFail?: boolean; adminConfirmInstapay?: boolean }
): Promise<ProcessPaymentResult> {
  const donation = await prisma.donation.findUnique({
    where: { id: donationId },
    include: {
      streamer: { include: { streamerProfile: true } },
      donor: true,
    },
  });

  if (!donation) {
    return { ok: false, status: "FAILED", error: "Donation not found" };
  }

  if (donation.status === "COMPLETED") {
    return {
      ok: true,
      status: "COMPLETED",
      gatewayTransactionId: donation.gatewayTransactionId ?? "already-completed",
    };
  }

  if (donation.status === "FLAGGED") {
    return {
      ok: false,
      status: "FAILED",
      error: "Flagged donations must be approved by admin first",
    };
  }

  if (options?.forceFail) {
    await failDonation(donation.id, "Gateway declined payment");
    return { ok: false, status: "FAILED", error: "Gateway declined payment" };
  }

  // InstaPay: wait for admin confirmation unless explicitly confirming
  if (donation.gateway === "INSTAPAY" && !options?.adminConfirmInstapay) {
    const reference = `IP-${randomBytes(4).toString("hex").toUpperCase()}`;
    await prisma.donation.update({
      where: { id: donation.id },
      data: {
        status: "PENDING",
        gatewayTransactionId: reference,
      },
    });
    return {
      ok: true,
      status: "PENDING",
      gatewayTransactionId: reference,
      instapayReference: reference,
    };
  }

  const gatewayTransactionId =
    donation.gatewayTransactionId ??
    `${donation.gateway}-${randomBytes(6).toString("hex")}`;

  const completed = await completeDonation(donation.id, gatewayTransactionId);
  if (completed) {
    // Fire-and-forget realtime alert (do not fail payment on Pusher errors)
    void broadcastCompletedDonation(donation.id).catch((err) =>
      console.error("[pusher] broadcast after complete failed", err)
    );
  }
  return { ok: true, status: "COMPLETED", gatewayTransactionId };
}

async function failDonation(donationId: string, reason: string) {
  const donation = await prisma.donation.findUniqueOrThrow({
    where: { id: donationId },
  });

  await prisma.$transaction(async (tx) => {
    await tx.donation.update({
      where: { id: donationId },
      data: {
        status: "FAILED",
        flaggedReason: reason,
        processedAt: new Date(),
      },
    });

    await tx.transaction.create({
      data: {
        type: "DONATION",
        amount: donation.amount,
        userId: donation.donorId,
        streamerId: donation.streamerId,
        donationId: donation.id,
        balanceBefore: 0,
        balanceAfter: 0,
        description: `Donation failed: ${reason}`,
      },
    });
  });
}

/** @returns true when donation newly completed (false if already completed) */
async function completeDonation(
  donationId: string,
  gatewayTransactionId: string
): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const donation = await tx.donation.findUniqueOrThrow({
      where: { id: donationId },
      include: {
        streamer: { include: { streamerProfile: true } },
      },
    });

    if (donation.status === "COMPLETED") return false;

    const profile = donation.streamer.streamerProfile;
    if (!profile) {
      throw new Error("Streamer profile missing");
    }

    const balanceBefore = profile.totalEarnings;
    const balanceAfter = roundMoney(
      balanceBefore + donation.streamerPayoutAmount
    );

    await tx.donation.update({
      where: { id: donationId },
      data: {
        status: "COMPLETED",
        gatewayTransactionId,
        processedAt: new Date(),
        flaggedReason: null,
      },
    });

    await tx.streamerProfile.update({
      where: { id: profile.id },
      data: { totalEarnings: balanceAfter },
    });

    // Ledger entries
    await tx.transaction.create({
      data: {
        type: "DONATION",
        amount: donation.amount,
        userId: donation.donorId,
        streamerId: donation.streamerId,
        donationId: donation.id,
        balanceBefore,
        balanceAfter,
        description: `Tip of ${donation.amount} EGP completed`,
      },
    });

    await tx.transaction.create({
      data: {
        type: "PLATFORM_COMMISSION",
        amount: donation.platformCommission,
        streamerId: donation.streamerId,
        donationId: donation.id,
        balanceBefore: 0,
        balanceAfter: donation.platformCommission,
        description: `Platform commission ${donation.platformCommission} EGP`,
      },
    });

    if (donation.gatewayFee > 0) {
      await tx.transaction.create({
        data: {
          type: "GATEWAY_FEE",
          amount: donation.gatewayFee,
          streamerId: donation.streamerId,
          donationId: donation.id,
          balanceBefore: 0,
          balanceAfter: 0,
          description: `Gateway fee ${donation.gatewayFee} EGP (${donation.gateway})`,
        },
      });
    }

    // Bonus: 1 point per 10 EGP tipped
    const points = Math.floor(donation.amount / 10);
    if (points > 0) {
      await tx.bonusPoint.create({
        data: {
          userId: donation.donorId,
          points,
          reason: `Tip bonus for donation ${donation.id}`,
        },
      });
    }

    // Resolve flagged record if any
    await tx.flaggedTransaction.updateMany({
      where: { donationId: donation.id, resolved: false },
      data: { resolved: true },
    });

    return true;
  });
}

export async function refundDonation(donationId: string, adminId?: string) {
  const donation = await prisma.donation.findUniqueOrThrow({
    where: { id: donationId },
  });

  await prisma.$transaction(async (tx) => {
    await tx.donation.update({
      where: { id: donationId },
      data: {
        status: "FAILED",
        processedAt: new Date(),
        flaggedReason: "Rejected by admin / refunded",
      },
    });

    await tx.transaction.create({
      data: {
        type: "REFUND",
        amount: donation.amount,
        userId: donation.donorId,
        streamerId: donation.streamerId,
        donationId: donation.id,
        adminId: adminId ?? null,
        balanceBefore: 0,
        balanceAfter: 0,
        description: "Simulated refund after admin rejection",
      },
    });

    await tx.flaggedTransaction.updateMany({
      where: { donationId, resolved: false },
      data: { resolved: true, resolvedByAdminId: adminId ?? null },
    });
  });
}
