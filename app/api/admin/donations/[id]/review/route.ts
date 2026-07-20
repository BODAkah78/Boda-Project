import { logAdminAction, requireAdmin } from "@/lib/admin";
import { processPayment, refundDonation } from "@/lib/payments";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const reviewSchema = z.object({
  action: z.enum(["approve", "reject"]),
});

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  const donation = await prisma.donation.findUnique({
    where: { id: params.id },
    include: {
      donor: { select: { id: true, isDonorVerified: true, tipperId: true } },
      flaggedTransaction: true,
    },
  });

  if (!donation) {
    return NextResponse.json({ error: "Donation not found" }, { status: 404 });
  }

  if (donation.status !== "FLAGGED") {
    return NextResponse.json(
      { error: "Only FLAGGED donations can be reviewed" },
      { status: 400 }
    );
  }

  if (parsed.data.action === "reject") {
    await refundDonation(donation.id, session.user.id);
    await logAdminAction({
      adminId: session.user.id,
      action: "donation.reject",
      targetUserId: donation.donorId,
      details: { donationId: donation.id },
    });
    return NextResponse.json({ success: true, status: "FAILED" });
  }

  // Approve — require donor verification for anti-whale
  if (
    donation.flaggedTransaction?.requiredDonorVerification &&
    !donation.donor.isDonorVerified
  ) {
    return NextResponse.json(
      {
        error:
          "Donor is not verified yet. Approve donor verification first, then process.",
      },
      { status: 400 }
    );
  }

  await prisma.donation.update({
    where: { id: donation.id },
    data: { status: "PENDING", flaggedReason: null },
  });

  const payment = await processPayment(donation.id);

  await logAdminAction({
    adminId: session.user.id,
    action: "donation.approve",
    targetUserId: donation.donorId,
    details: { donationId: donation.id, payment },
  });

  return NextResponse.json({ success: true, payment });
}
