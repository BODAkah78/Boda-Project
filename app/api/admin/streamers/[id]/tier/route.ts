import { logAdminAction, requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { setStreamerTier } from "@/lib/subscription";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const tierSchema = z.object({
  tier: z.enum(["FREE", "SILVER", "GOLD"]),
});

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = tierSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid tier" }, { status: 400 });
  }

  const streamer = await prisma.user.findUnique({
    where: { id: params.id },
    include: { streamerProfile: true },
  });

  if (!streamer?.streamerProfile || streamer.role !== "STREAMER") {
    return NextResponse.json({ error: "Streamer not found" }, { status: 404 });
  }

  const { tier } = parsed.data;
  await setStreamerTier(streamer.streamerProfile.id, tier);

  await logAdminAction({
    adminId: session.user.id,
    action: "streamer.set_tier",
    targetUserId: streamer.id,
    details: { tier },
  });

  return NextResponse.json({ success: true, tier });
}
