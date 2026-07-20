import { auth } from "@/auth";
import { setStreamerTier } from "@/lib/subscription";
import { TIER_CONFIGS } from "@/lib/tiers";
import { prisma } from "@/lib/prisma";
import type { StreamerTier } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const upgradeSchema = z.object({
  tier: z.enum(["FREE", "SILVER", "GOLD"]),
});

export async function GET() {
  const session = await auth();
  if (
    !session?.user?.id ||
    session.user.role !== "STREAMER" ||
    session.user.needsRegistration
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const profile = await prisma.streamerProfile.findUnique({
    where: { userId: session.user.id },
    select: {
      tier: true,
      subscriptions: {
        where: { isActive: true },
        take: 1,
        orderBy: { startDate: "desc" },
        select: { tier: true, startDate: true, endDate: true },
      },
    },
  });

  if (!profile) {
    return NextResponse.json(
      { error: "Streamer profile not found" },
      { status: 404 }
    );
  }

  const active = profile.subscriptions[0];

  return NextResponse.json({
    tier: profile.tier,
    config: TIER_CONFIGS[profile.tier],
    subscription: active
      ? {
          tier: active.tier,
          startDate: active.startDate,
          endDate: active.endDate,
        }
      : null,
  });
}

/**
 * Mock payment + tier change.
 * POST { tier: "FREE" | "SILVER" | "GOLD" }
 */
export async function POST(request: NextRequest) {
  const session = await auth();
  if (
    !session?.user?.id ||
    session.user.role !== "STREAMER" ||
    session.user.kycStatus !== "VERIFIED" ||
    session.user.needsRegistration
  ) {
    return NextResponse.json(
      { error: "Verified streamers only." },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = upgradeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid tier. Use FREE, SILVER, or GOLD." },
      { status: 400 }
    );
  }

  const targetTier: StreamerTier = parsed.data.tier;

  const profile = await prisma.streamerProfile.findUnique({
    where: { userId: session.user.id },
    select: { id: true, tier: true },
  });

  if (!profile) {
    return NextResponse.json(
      { error: "Streamer profile not found" },
      { status: 404 }
    );
  }

  if (profile.tier === targetTier) {
    return NextResponse.json({
      success: true,
      tier: profile.tier,
      message: `Already on ${targetTier}.`,
    });
  }

  const price = TIER_CONFIGS[targetTier].monthlyPriceEgp;
  if (price > 0) {
    console.info(
      `[billing] mock charge ${price} EGP for streamer ${session.user.id} → ${targetTier}`
    );
  }

  const tier = await setStreamerTier(profile.id, targetTier);

  return NextResponse.json({
    success: true,
    tier,
    mockPayment: price > 0,
    amountEgp: price,
    message:
      targetTier === "FREE"
        ? "Switched to Free tier."
        : `Upgraded to ${targetTier} (mock payment of ${price} EGP successful).`,
  });
}
