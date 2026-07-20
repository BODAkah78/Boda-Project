import { auth } from "@/auth";
import { createStreamerPayout } from "@/lib/payout-service";
import {
  getDailyPayoutTotal,
  getRemainingDailyPayoutAllowance,
} from "@/lib/payouts";
import { prisma } from "@/lib/prisma";
import { getPlatformConfig } from "@/lib/settings";
import { createPayoutRequestSchema } from "@/lib/validations/payout";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  const session = await auth();

  if (!session?.user?.id || session.user.needsRegistration) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  if (session.user.role !== "STREAMER") {
    return NextResponse.json(
      { error: "Only streamers can request payouts." },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = createPayoutRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed.", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const result = await createStreamerPayout({
    userId: session.user.id,
    amount: parsed.data.amount,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json(
    {
      success: true,
      payoutRequest: result.payoutRequest,
      instant: result.instant,
    },
    { status: 201 }
  );
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "STREAMER") {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const profile = await prisma.streamerProfile.findUnique({
    where: { userId: session.user.id },
    select: { id: true, totalEarnings: true, tier: true },
  });

  if (!profile) {
    return NextResponse.json({ error: "Streamer profile not found." }, { status: 404 });
  }

  const config = await getPlatformConfig();
  const dailyTotal = await getDailyPayoutTotal(prisma, profile.id);

  return NextResponse.json({
    balance: profile.totalEarnings,
    tier: profile.tier,
    limits: {
      minPayoutEgp: config.minPayoutEgp,
      maxPayoutAmountEgp: config.maxPayoutEgp,
      dailyTotalEgp: dailyTotal,
      remainingTodayEgp: getRemainingDailyPayoutAllowance(dailyTotal),
    },
  });
}
