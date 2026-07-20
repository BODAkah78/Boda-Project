import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

export async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "SUPER_ADMIN") {
    return null;
  }
  if (session.user.isBanned) return null;
  return session;
}

export async function logAdminAction(params: {
  adminId: string;
  action: string;
  targetUserId?: string | null;
  details?: Prisma.InputJsonValue;
}) {
  await prisma.adminActionLog.create({
    data: {
      adminId: params.adminId,
      action: params.action,
      targetUserId: params.targetUserId ?? null,
      details: params.details ?? undefined,
    },
  });
}
