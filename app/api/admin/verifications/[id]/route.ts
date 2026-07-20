import { logAdminAction, requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const schema = z.object({
  action: z.enum(["approve", "reject"]),
  remarks: z.string().trim().max(500).optional(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const verification = await prisma.donorVerification.findUnique({
    where: { id: params.id },
  });

  if (!verification) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const approved = parsed.data.action === "approve";

  await prisma.$transaction(async (tx) => {
    await tx.donorVerification.update({
      where: { id: verification.id },
      data: {
        status: approved ? "VERIFIED" : "REJECTED",
        remarks: parsed.data.remarks ?? null,
      },
    });

    await tx.user.update({
      where: { id: verification.donorId },
      data: {
        isDonorVerified: approved,
        kycStatus: approved ? "VERIFIED" : "REJECTED",
      },
    });
  });

  await logAdminAction({
    adminId: session.user.id,
    action: approved ? "donor.verify" : "donor.reject_verification",
    targetUserId: verification.donorId,
    details: { verificationId: verification.id },
  });

  return NextResponse.json({ success: true });
}
