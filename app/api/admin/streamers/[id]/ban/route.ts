import { logAdminAction, requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const banSchema = z.object({
  banned: z.boolean(),
  reason: z.string().trim().max(500).optional(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = banSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { id: params.id } });
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  if (user.role === "SUPER_ADMIN") {
    return NextResponse.json(
      { error: "Cannot ban a super admin" },
      { status: 400 }
    );
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      isBanned: parsed.data.banned,
      banReason: parsed.data.banned
        ? parsed.data.reason || "Banned by admin"
        : null,
    },
  });

  await logAdminAction({
    adminId: session.user.id,
    action: parsed.data.banned ? "user.ban" : "user.unban",
    targetUserId: user.id,
    details: { reason: parsed.data.reason },
  });

  return NextResponse.json({ success: true });
}
