import { auth } from "@/auth";
import { calculateTipFees } from "@/lib/fees";
import { processPayment } from "@/lib/payments";
import { prisma } from "@/lib/prisma";
import { assertCleanMessage } from "@/lib/profanity";
import {
  getClientIp,
  rateLimit,
  rateLimitHeaders,
} from "@/lib/rate-limit";
import { getPlatformConfig } from "@/lib/settings";
import {
  MIN_DONATION_AMOUNT_EGP,
  validateDonationAmount,
} from "@/lib/tiers";
import {
  createDonationSchema,
  isAntiWhaleDonation,
} from "@/lib/validations/donation";
import { NextRequest, NextResponse } from "next/server";

const DONATION_RATE_LIMIT = { limit: 20, windowMs: 60_000 } as const;

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const limitResult = rateLimit(`donations:${ip}`, DONATION_RATE_LIMIT);

  if (!limitResult.success) {
    return NextResponse.json(
      { error: "Too many donation attempts. Please try again later." },
      { status: 429, headers: rateLimitHeaders(limitResult) }
    );
  }

  const session = await auth();
  const donorId = session?.user?.id;

  if (!donorId || session.user.needsRegistration) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401, headers: rateLimitHeaders(limitResult) }
    );
  }

  if (session.user.isBanned) {
    return NextResponse.json(
      { error: "Banned accounts cannot create donations." },
      { status: 403, headers: rateLimitHeaders(limitResult) }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body." },
      { status: 400, headers: rateLimitHeaders(limitResult) }
    );
  }

  const parsed = createDonationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed.",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400, headers: rateLimitHeaders(limitResult) }
    );
  }

  const {
    streamerId,
    amount,
    message,
    isAnonymous,
    feeCovered,
    feeAbsorbed,
    gateway,
  } = parsed.data;

  const amountError = validateDonationAmount(amount);
  if (amountError) {
    return NextResponse.json(
      { error: amountError },
      { status: 400, headers: rateLimitHeaders(limitResult) }
    );
  }

  const cleanError = assertCleanMessage(message);
  if (cleanError) {
    return NextResponse.json(
      { error: cleanError },
      { status: 400, headers: rateLimitHeaders(limitResult) }
    );
  }

  if (streamerId === donorId) {
    return NextResponse.json(
      { error: "You cannot donate to yourself." },
      { status: 400, headers: rateLimitHeaders(limitResult) }
    );
  }

  const config = await getPlatformConfig();

  const [streamer, donor] = await Promise.all([
    prisma.user.findUnique({
      where: { id: streamerId },
      include: {
        streamerProfile: {
          include: {
            subscriptions: {
              where: { isActive: true },
              take: 1,
              orderBy: { startDate: "desc" },
            },
          },
        },
      },
    }),
    prisma.user.findUnique({
      where: { id: donorId },
      select: { isDonorVerified: true },
    }),
  ]);

  if (!streamer || streamer.role !== "STREAMER" || !streamer.streamerProfile) {
    return NextResponse.json(
      { error: "Streamer not found." },
      { status: 404, headers: rateLimitHeaders(limitResult) }
    );
  }

  if (streamer.isBanned) {
    return NextResponse.json(
      { error: "This streamer is not accepting donations." },
      { status: 403, headers: rateLimitHeaders(limitResult) }
    );
  }

  if (streamer.kycStatus !== "VERIFIED") {
    return NextResponse.json(
      { error: "Streamer KYC is not verified." },
      { status: 403, headers: rateLimitHeaders(limitResult) }
    );
  }

  const tier =
    streamer.streamerProfile.subscriptions[0]?.tier ??
    streamer.streamerProfile.tier;

  const fees = calculateTipFees({
    amount,
    tier,
    gateway,
    feeCovered,
    config,
  });

  const needsFlag =
    isAntiWhaleDonation(amount, config.antiWhaleThresholdEgp) &&
    !donor?.isDonorVerified;

  const flaggedReason = needsFlag
    ? `amount > ${config.antiWhaleThresholdEgp} EGP — donor verification required`
    : null;

  const donation = await prisma.$transaction(async (tx) => {
    const created = await tx.donation.create({
      data: {
        donorId,
        streamerId: streamer.id,
        amount,
        message: message || null,
        isAnonymous,
        feeCovered,
        feeAbsorbed,
        status: needsFlag ? "FLAGGED" : "PENDING",
        gateway,
        platformCommission: fees.platformCommission,
        gatewayFee: fees.gatewayFee,
        streamerPayoutAmount: fees.streamerPayoutAmount,
        flaggedReason,
      },
    });

    if (needsFlag && flaggedReason) {
      await tx.flaggedTransaction.create({
        data: {
          donationId: created.id,
          flagReason: flaggedReason,
          requiredDonorVerification: true,
          resolved: false,
        },
      });
    }

    return created;
  });

  // Flagged: do not process payment
  if (needsFlag) {
    return NextResponse.json(
      {
        success: true,
        donation: {
          id: donation.id,
          status: donation.status,
          amount: donation.amount,
          platformCommission: donation.platformCommission,
          gatewayFee: donation.gatewayFee,
          streamerPayoutAmount: donation.streamerPayoutAmount,
          flaggedReason: donation.flaggedReason,
        },
        fees,
        message:
          "Donation flagged for anti-whale review. Complete donor verification.",
      },
      { status: 201, headers: rateLimitHeaders(limitResult) }
    );
  }

  const payment = await processPayment(donation.id);

  const refreshed = await prisma.donation.findUnique({
    where: { id: donation.id },
    select: {
      id: true,
      status: true,
      amount: true,
      platformCommission: true,
      gatewayFee: true,
      streamerPayoutAmount: true,
      gateway: true,
      gatewayTransactionId: true,
      createdAt: true,
    },
  });

  return NextResponse.json(
    {
      success: payment.ok,
      donation: refreshed,
      fees: {
        ...fees,
        donorPays: fees.donorPays,
      },
      payment,
      limits: { minDonationAmountEgp: MIN_DONATION_AMOUNT_EGP },
    },
    { status: 201, headers: rateLimitHeaders(limitResult) }
  );
}

/** Fee preview helper */
export async function GET(request: NextRequest) {
  const amount = Number(request.nextUrl.searchParams.get("amount") ?? "0");
  const gateway = (request.nextUrl.searchParams.get("gateway") ??
    "PAYMOB") as "PAYMOB" | "FAWRY" | "INSTAPAY";
  const tier = (request.nextUrl.searchParams.get("tier") ?? "FREE") as
    | "FREE"
    | "SILVER"
    | "GOLD";
  const feeCovered =
    request.nextUrl.searchParams.get("feeCovered") === "true" ||
    request.nextUrl.searchParams.get("absorbFees") === "true";

  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: "Invalid amount" }, { status: 400 });
  }

  const config = await getPlatformConfig();
  const fees = calculateTipFees({ amount, tier, gateway, feeCovered, config });
  return NextResponse.json({ fees });
}
