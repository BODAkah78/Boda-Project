import { logAdminAction, requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const updateSchema = z.object({
  type: z.enum(["INSTAPAY", "WALLET", "BANK"]).optional(),
  accountName: z.string().trim().min(2).max(120).optional(),
  accountNumber: z.string().trim().min(2).max(200).optional(),
  isActive: z.boolean().optional(),
  notes: z.string().trim().max(500).optional().nullable(),
});

export async function PATCH(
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

  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }

  const existing = await prisma.platformPaymentMethod.findUnique({
    where: { id: params.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const account = await prisma.platformPaymentMethod.update({
    where: { id: params.id },
    data: {
      ...(parsed.data.type !== undefined ? { type: parsed.data.type } : {}),
      ...(parsed.data.accountName !== undefined
        ? { accountName: parsed.data.accountName }
        : {}),
      ...(parsed.data.accountNumber !== undefined
        ? { accountNumber: parsed.data.accountNumber }
        : {}),
      ...(parsed.data.isActive !== undefined
        ? { isActive: parsed.data.isActive }
        : {}),
      ...(parsed.data.notes !== undefined
        ? { notes: parsed.data.notes || null }
        : {}),
    },
  });

  await logAdminAction({
    adminId: session.user.id,
    action: "platform_payment.update",
    details: { id: account.id },
  });

  return NextResponse.json({ success: true, account });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const existing = await prisma.platformPaymentMethod.findUnique({
    where: { id: params.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await prisma.platformPaymentMethod.delete({ where: { id: params.id } });

  await logAdminAction({
    adminId: session.user.id,
    action: "platform_payment.delete",
    details: { id: params.id, type: existing.type },
  });

  return NextResponse.json({ success: true });
}
