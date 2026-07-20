import { logAdminAction, requireAdmin } from "@/lib/admin";
import { processPayment } from "@/lib/payments";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const donation = await prisma.donation.findUnique({
    where: { id: params.id },
  });

  if (!donation || donation.gateway !== "INSTAPAY") {
    return NextResponse.json(
      { error: "InstaPay donation not found" },
      { status: 404 }
    );
  }

  if (donation.status !== "PENDING") {
    return NextResponse.json(
      { error: "Donation is not pending confirmation" },
      { status: 400 }
    );
  }

  const payment = await processPayment(donation.id, {
    adminConfirmInstapay: true,
  });

  await logAdminAction({
    adminId: session.user.id,
    action: "donation.confirm_instapay",
    targetUserId: donation.donorId,
    details: { donationId: donation.id },
  });

  return NextResponse.json({ success: true, payment });
}
