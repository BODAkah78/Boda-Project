import { logAdminAction, requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const createSchema = z.object({
  type: z.enum(["INSTAPAY", "WALLET", "BANK"]),
  accountName: z.string().trim().min(2).max(120),
  accountNumber: z.string().trim().min(2).max(200),
  isActive: z.boolean().optional().default(true),
  notes: z.string().trim().max(500).optional().nullable(),
});

export async function GET() {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const accounts = await prisma.platformPaymentMethod.findMany({
    orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ accounts });
}

export async function POST(request: NextRequest) {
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

  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const account = await prisma.platformPaymentMethod.create({
    data: {
      type: parsed.data.type,
      accountName: parsed.data.accountName,
      accountNumber: parsed.data.accountNumber,
      isActive: parsed.data.isActive,
      notes: parsed.data.notes || null,
    },
  });

  await logAdminAction({
    adminId: session.user.id,
    action: "platform_payment.create",
    details: { id: account.id, type: account.type },
  });

  return NextResponse.json({ success: true, account }, { status: 201 });
}
