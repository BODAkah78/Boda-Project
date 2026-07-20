import { prisma } from "@/lib/prisma";
import {
  assertPayoutWithinLimits,
  getUtcDayBounds,
} from "@/lib/payouts";
import { getPlatformConfig } from "@/lib/settings";
import { roundMoney } from "@/lib/tiers";
import type { StreamerTier } from "@prisma/client";

/**
 * Next valid payout processing day using PayoutSchedule (skip inactive / Friday).
 * Silver: next working day (not today). Gold: immediate (caller handles).
 */
export async function getNextWorkingPayoutDate(
  from: Date = new Date(),
  opts?: { skipToday?: boolean }
): Promise<Date> {
  const schedules = await prisma.payoutSchedule.findMany();
  const activeDays = new Set(
    schedules.filter((s) => s.isActive).map((s) => s.dayOfWeek)
  );

  // Fallback: all days except Friday
  if (activeDays.size === 0) {
    for (let d = 0; d <= 6; d++) {
      if (d !== 5) activeDays.add(d);
    }
  }

  const candidate = new Date(from);
  candidate.setUTCHours(12, 0, 0, 0);

  if (opts?.skipToday) {
    candidate.setUTCDate(candidate.getUTCDate() + 1);
  }

  for (let i = 0; i < 14; i++) {
    if (activeDays.has(candidate.getUTCDay())) {
      return candidate;
    }
    candidate.setUTCDate(candidate.getUTCDate() + 1);
  }

  return candidate;
}

export async function isWorkingPayoutDay(date: Date = new Date()): Promise<boolean> {
  const day = date.getUTCDay();
  const schedule = await prisma.payoutSchedule.findUnique({
    where: { dayOfWeek: day },
  });
  if (schedule) return schedule.isActive;
  return day !== 5;
}

export type CreatePayoutResult =
  | {
      ok: true;
      payoutRequest: {
        id: string;
        amount: number;
        status: string;
        scheduledDate: Date;
        processedDate: Date | null;
      };
      instant: boolean;
    }
  | { ok: false; error: string };

export async function createStreamerPayout(params: {
  userId: string;
  amount: number;
}): Promise<CreatePayoutResult> {
  const config = await getPlatformConfig();

  if (params.amount < config.minPayoutEgp) {
    return {
      ok: false,
      error: `Minimum payout is ${config.minPayoutEgp} EGP`,
    };
  }

  if (params.amount > config.maxPayoutEgp) {
    return {
      ok: false,
      error: `Maximum payout is ${config.maxPayoutEgp} EGP`,
    };
  }

  const user = await prisma.user.findUnique({
    where: { id: params.userId },
    include: { streamerProfile: true },
  });

  if (!user?.streamerProfile || user.role !== "STREAMER") {
    return { ok: false, error: "Streamer profile not found" };
  }

  if (user.isBanned) {
    return { ok: false, error: "Banned streamers cannot request payouts" };
  }

  if (user.kycStatus !== "VERIFIED") {
    return { ok: false, error: "KYC verification required" };
  }

  if (!user.streamerProfile.payoutMethod) {
    return { ok: false, error: "Configure a payout method first" };
  }

  if (params.amount > user.streamerProfile.totalEarnings) {
    return { ok: false, error: "Payout amount exceeds available earnings" };
  }

  const pending = await prisma.payoutRequest.findFirst({
    where: {
      streamerId: user.streamerProfile.id,
      status: "PENDING",
    },
  });

  if (pending) {
    return {
      ok: false,
      error: "You already have a pending payout request",
    };
  }

  const limitCheck = await assertPayoutWithinLimits(
    prisma,
    user.streamerProfile.id,
    params.amount
  );
  if (!limitCheck.ok) {
    return { ok: false, error: limitCheck.error };
  }

  const tier = user.streamerProfile.tier as StreamerTier;

  // GOLD: instant payout
  if (tier === "GOLD") {
    const result = await prisma.$transaction(async (tx) => {
      const profile = await tx.streamerProfile.findUniqueOrThrow({
        where: { id: user.streamerProfile!.id },
      });

      if (params.amount > profile.totalEarnings) {
        throw new Error("Insufficient balance");
      }

      const balanceBefore = profile.totalEarnings;
      const balanceAfter = roundMoney(balanceBefore - params.amount);

      const payoutRequest = await tx.payoutRequest.create({
        data: {
          streamerId: profile.id,
          amount: params.amount,
          status: "PROCESSED",
          scheduledDate: new Date(),
          processedDate: new Date(),
        },
      });

      await tx.streamerProfile.update({
        where: { id: profile.id },
        data: { totalEarnings: balanceAfter },
      });

      await tx.transaction.create({
        data: {
          type: "PAYOUT",
          amount: params.amount,
          streamerId: user.id,
          balanceBefore,
          balanceAfter,
          description: `Instant GOLD payout ${params.amount} EGP`,
        },
      });

      return payoutRequest;
    });

    return {
      ok: true,
      instant: true,
      payoutRequest: {
        id: result.id,
        amount: result.amount,
        status: result.status,
        scheduledDate: result.scheduledDate,
        processedDate: result.processedDate,
      },
    };
  }

  // SILVER: next working day; FREE: next working day (may be today if valid)
  const skipToday = tier === "SILVER";
  const scheduledDate = await getNextWorkingPayoutDate(new Date(), {
    skipToday,
  });

  const payoutRequest = await prisma.payoutRequest.create({
    data: {
      streamerId: user.streamerProfile.id,
      amount: params.amount,
      status: "PENDING",
      scheduledDate,
    },
  });

  return {
    ok: true,
    instant: false,
    payoutRequest: {
      id: payoutRequest.id,
      amount: payoutRequest.amount,
      status: payoutRequest.status,
      scheduledDate: payoutRequest.scheduledDate,
      processedDate: payoutRequest.processedDate,
    },
  };
}

export async function processPayoutRequest(
  payoutRequestId: string,
  adminId?: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const working = await isWorkingPayoutDay(new Date());
  if (!working) {
    return { ok: false, error: "Payouts are not processed on Fridays / inactive days" };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const req = await tx.payoutRequest.findUniqueOrThrow({
        where: { id: payoutRequestId },
        include: { streamer: true },
      });

      if (req.status !== "PENDING") {
        throw new Error("Payout is not pending");
      }

      const profile = req.streamer;
      if (req.amount > profile.totalEarnings) {
        throw new Error("Insufficient streamer balance");
      }

      const balanceBefore = profile.totalEarnings;
      const balanceAfter = roundMoney(balanceBefore - req.amount);

      await tx.payoutRequest.update({
        where: { id: req.id },
        data: {
          status: "PROCESSED",
          processedDate: new Date(),
        },
      });

      await tx.streamerProfile.update({
        where: { id: profile.id },
        data: { totalEarnings: balanceAfter },
      });

      await tx.transaction.create({
        data: {
          type: "PAYOUT",
          amount: req.amount,
          streamerId: profile.userId,
          adminId: adminId ?? null,
          balanceBefore,
          balanceAfter,
          description: `Payout processed ${req.amount} EGP`,
        },
      });
    });
    return { ok: true };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Failed to process payout",
    };
  }
}

export async function processDuePayouts(adminId?: string) {
  if (!(await isWorkingPayoutDay())) {
    return { processed: 0, skipped: true as const };
  }

  const { end } = getUtcDayBounds(new Date());
  const due = await prisma.payoutRequest.findMany({
    where: {
      status: "PENDING",
      scheduledDate: { lte: end },
    },
  });

  let processed = 0;
  for (const req of due) {
    const result = await processPayoutRequest(req.id, adminId);
    if (result.ok) processed += 1;
  }

  return { processed, skipped: false as const };
}
