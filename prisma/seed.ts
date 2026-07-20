import {
  PrismaClient,
  Role,
  KycStatus,
  StreamerTier,
} from "@prisma/client";
import { encryptNationalId, encryptPayoutMethod } from "../lib/crypto";
import { TIER_CONFIGS, getPlatformCommissionRate } from "../lib/tiers";

/**
 * Fail fast with a clear message when required env vars are missing.
 */
function assertSeedEnv(): void {
  const missing: string[] = [];
  const databaseUrl = process.env.DATABASE_URL?.trim() ?? "";
  const encryptionKey = process.env.ENCRYPTION_KEY?.trim() ?? "";

  if (!databaseUrl || databaseUrl.includes("user:password@localhost")) {
    missing.push("DATABASE_URL (set a real PostgreSQL connection string)");
  }

  if (!encryptionKey) {
    missing.push("ENCRYPTION_KEY");
  } else if (!/^[0-9a-fA-F]{64}$/.test(encryptionKey)) {
    throw new Error(
      [
        "Seed aborted: ENCRYPTION_KEY must be a 64-character hex string (32 bytes).",
        "Generate one with:  openssl rand -hex 32",
        "Then add it to your .env file.",
      ].join("\n")
    );
  }

  if (missing.length > 0) {
    throw new Error(
      [
        "Seed aborted: missing or unconfigured environment variable(s):",
        ...missing.map((item) => `  - ${item}`),
        "",
        "1. Ensure `.env` exists with a real Neon/Supabase DATABASE_URL",
        "2. Set ENCRYPTION_KEY with:  openssl rand -hex 32",
        "3. Run:  npx prisma db push",
        "4. Run:  npx prisma db seed",
      ].join("\n")
    );
  }
}

assertSeedEnv();

const prisma = new PrismaClient();

/** Expected platform commission rates (must match lib/tiers.ts). */
const EXPECTED_COMMISSION: Record<StreamerTier, number> = {
  FREE: 0.04,
  SILVER: 0.03,
  GOLD: 0.02,
};

function assertTierCommissionConfig(): void {
  for (const tier of Object.keys(EXPECTED_COMMISSION) as StreamerTier[]) {
    const rate = getPlatformCommissionRate(tier);
    const expected = EXPECTED_COMMISSION[tier];
    if (rate !== expected) {
      throw new Error(
        `Tier commission mismatch for ${tier}: expected ${expected * 100}%, got ${rate * 100}%`
      );
    }
  }
  console.log("✓ Tier commission config verified (FREE 4%, SILVER 3%, GOLD 2%)");
}

async function upsertStreamerWithTier(params: {
  email: string;
  name: string;
  tipperId: string;
  tier: StreamerTier;
  bio: string;
  nationalId: string;
}): Promise<void> {
  const { email, name, tipperId, tier, bio, nationalId } = params;
  const config = TIER_CONFIGS[tier];

  const user = await prisma.user.upsert({
    where: { email },
    update: {
      role: Role.STREAMER,
      agreedToTerms: true,
      kycStatus: KycStatus.VERIFIED,
      name,
      tipperId,
      bio,
      nationalId: encryptNationalId(nationalId),
      nationalIdImageUrl: `https://example.com/kyc/${tipperId}-national-id.jpg`,
    },
    create: {
      email,
      name,
      tipperId,
      role: Role.STREAMER,
      agreedToTerms: true,
      kycStatus: KycStatus.VERIFIED,
      bio,
      nationalId: encryptNationalId(nationalId),
      nationalIdImageUrl: `https://example.com/kyc/${tipperId}-national-id.jpg`,
      isDonorVerified: false,
    },
  });

  const profile = await prisma.streamerProfile.upsert({
    where: { userId: user.id },
    update: {
      tier,
      payoutMethod: encryptPayoutMethod({
        type: "vodafone_cash",
        details: "01012345678",
      }),
      obsOverlayEnabled: tier !== "FREE",
    },
    create: {
      userId: user.id,
      tier,
      totalEarnings: 0,
      payoutMethod: encryptPayoutMethod({
        type: "vodafone_cash",
        details: "01012345678",
      }),
      optOutLeaderboard: false,
      obsOverlayEnabled: tier !== "FREE",
      customBadge: null,
    },
  });

  // Deactivate any other active subscriptions, then ensure this tier is active
  await prisma.streamerSubscription.updateMany({
    where: {
      streamerId: profile.id,
      isActive: true,
      NOT: { tier },
    },
    data: { isActive: false, endDate: new Date() },
  });

  const existingSubscription = await prisma.streamerSubscription.findFirst({
    where: {
      streamerId: profile.id,
      tier,
      isActive: true,
    },
  });

  if (!existingSubscription) {
    await prisma.streamerSubscription.create({
      data: {
        streamerId: profile.id,
        tier,
        startDate: new Date(),
        endDate: null,
        isActive: true,
      },
    });
  }

  const commissionPct = config.platformCommissionRate * 100;
  console.log(
    `✓ ${tier} streamer: ${email} (@${tipperId}) — ${config.monthlyPriceEgp} EGP/mo, ${commissionPct}% commission`
  );
}

async function main() {
  console.log("🌱 Seeding Tipper database…");

  assertTierCommissionConfig();

  // ─── PayoutSchedule: 6 days/week, Friday (5) inactive ────────────────────
  const days = [
    { dayOfWeek: 0, isActive: true },
    { dayOfWeek: 1, isActive: true },
    { dayOfWeek: 2, isActive: true },
    { dayOfWeek: 3, isActive: true },
    { dayOfWeek: 4, isActive: true },
    { dayOfWeek: 5, isActive: false }, // Friday inactive
    { dayOfWeek: 6, isActive: true },
  ];

  for (const day of days) {
    await prisma.payoutSchedule.upsert({
      where: { dayOfWeek: day.dayOfWeek },
      update: { isActive: day.isActive },
      create: day,
    });
  }

  console.log("✓ PayoutSchedule configured (Friday inactive)");

  // ─── Super Admin ─────────────────────────────────────────────────────────
  const admin = await prisma.user.upsert({
    where: { email: "admin@tipper.eg" },
    update: {
      role: Role.SUPER_ADMIN,
      agreedToTerms: true,
      kycStatus: KycStatus.VERIFIED,
    },
    create: {
      email: "admin@tipper.eg",
      name: "Tipper Admin",
      tipperId: "tipperadmin",
      role: Role.SUPER_ADMIN,
      agreedToTerms: true,
      kycStatus: KycStatus.VERIFIED,
      bio: "Platform super administrator",
      image: null,
    },
  });

  console.log(`✓ Super admin: ${admin.email} (@${admin.tipperId})`);

  // ─── Streamers for each commission tier (4% / 3% / 2%) ───────────────────
  await upsertStreamerWithTier({
    email: "free@tipper.eg",
    name: "Free Tier Streamer",
    tipperId: "freelive",
    tier: StreamerTier.FREE,
    bio: "FREE tier — 4% platform commission",
    nationalId: "29001010000001",
  });

  await upsertStreamerWithTier({
    email: "streamer@tipper.eg",
    name: "Ahmed Streamer",
    tipperId: "ahmedlive",
    tier: StreamerTier.SILVER,
    bio: "Egyptian gaming streamer — SILVER tier, 3% commission",
    nationalId: "29001011234567",
  });

  await upsertStreamerWithTier({
    email: "gold@tipper.eg",
    name: "Gold Tier Streamer",
    tipperId: "goldlive",
    tier: StreamerTier.GOLD,
    bio: "GOLD tier — 2% platform commission, priority support",
    nationalId: "29001010000003",
  });

  // ─── Test Donor ──────────────────────────────────────────────────────────
  const donor = await prisma.user.upsert({
    where: { email: "donor@tipper.eg" },
    update: {
      role: Role.USER,
      agreedToTerms: true,
    },
    create: {
      email: "donor@tipper.eg",
      name: "Sara Donor",
      tipperId: "saratips",
      role: Role.USER,
      agreedToTerms: true,
      kycStatus: KycStatus.NOT_SUBMITTED,
      bio: "Supporting Egyptian creators",
      isDonorVerified: true,
    },
  });

  const existingBonus = await prisma.bonusPoint.findFirst({
    where: {
      userId: donor.id,
      reason: "Welcome bonus — seed data",
    },
  });

  if (!existingBonus) {
    await prisma.bonusPoint.create({
      data: {
        userId: donor.id,
        points: 100,
        reason: "Welcome bonus — seed data",
      },
    });
  }

  console.log(`✓ Test donor: ${donor.email} (@${donor.tipperId})`);

  // ─── Sample Social Links (SILVER streamer + donor) ───────────────────────
  const silverStreamer = await prisma.user.findUniqueOrThrow({
    where: { email: "streamer@tipper.eg" },
    select: { id: true },
  });

  const socialLinks = [
    {
      userId: silverStreamer.id,
      platform: "twitch",
      url: "https://twitch.tv/ahmedlive",
    },
    {
      userId: silverStreamer.id,
      platform: "youtube",
      url: "https://youtube.com/@ahmedlive",
    },
    {
      userId: silverStreamer.id,
      platform: "twitter",
      url: "https://twitter.com/ahmedlive",
    },
    {
      userId: donor.id,
      platform: "twitter",
      url: "https://twitter.com/saratips",
    },
  ];

  for (const link of socialLinks) {
    const existing = await prisma.socialLink.findFirst({
      where: {
        userId: link.userId,
        platform: link.platform,
      },
    });

    if (!existing) {
      await prisma.socialLink.create({ data: link });
    }
  }

  console.log("✓ Sample social links created");

  // ─── KYC docs for all streamers ──────────────────────────────────────────
  const streamerEmails = [
    "free@tipper.eg",
    "streamer@tipper.eg",
    "gold@tipper.eg",
  ];

  for (const email of streamerEmails) {
    const user = await prisma.user.findUniqueOrThrow({
      where: { email },
      include: { streamerProfile: true },
    });

    if (!user.streamerProfile) continue;

    const existingDoc = await prisma.nationalIdDocument.findFirst({
      where: { userId: user.id },
    });

    if (!existingDoc) {
      await prisma.nationalIdDocument.create({
        data: {
          userId: user.id,
          streamerProfileId: user.streamerProfile.id,
          imageUrl: `https://example.com/kyc/${user.tipperId}-national-id.jpg`,
          status: "APPROVED",
          remarks: "Seed verification — approved",
        },
      });
    }
  }

  console.log("✓ KYC documents seeded for streamers");

  // ─── Verify active subscriptions match commission tiers ──────────────────
  const activeSubs = await prisma.streamerSubscription.findMany({
    where: { isActive: true },
    select: { tier: true, streamer: { select: { user: { select: { tipperId: true } } } } },
  });

  for (const sub of activeSubs) {
    const rate = getPlatformCommissionRate(sub.tier);
    console.log(
      `  → @${sub.streamer.user.tipperId}: ${sub.tier} → ${rate * 100}% commission`
    );
  }

  console.log("\n✅ Seed complete.\n");
  console.log("Accounts:");
  console.log("  Admin:    admin@tipper.eg    / @tipperadmin (SUPER_ADMIN)");
  console.log("  FREE:     free@tipper.eg     / @freelive    (4% commission)");
  console.log("  SILVER:   streamer@tipper.eg / @ahmedlive   (3% commission)");
  console.log("  GOLD:     gold@tipper.eg     / @goldlive    (2% commission)");
  console.log("  Donor:    donor@tipper.eg    / @saratips    (USER)");
  console.log("\nTier pricing:");
  console.log("  FREE:   0 EGP/mo   → 4% commission");
  console.log("  SILVER: 250 EGP/mo → 3% commission");
  console.log("  GOLD:   350 EGP/mo → 2% commission");
}

main()
  .catch((error) => {
    console.error(
      "Seed failed:",
      error instanceof Error ? error.message : error
    );
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
