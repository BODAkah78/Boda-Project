import type { StreamerTier } from "@prisma/client";
import { DEFAULT_PLATFORM_CONFIG } from "@/lib/settings-defaults";

/**
 * Platform tier pricing (EGP).
 *
 * FREE:   0 EGP/month   → 4% platform commission
 * SILVER: 250 EGP/month → 3% platform commission
 * GOLD:   350 EGP/month → 2% platform commission
 */
export interface TierConfig {
  tier: StreamerTier;
  monthlyPriceEgp: number;
  platformCommissionRate: number;
  label: string;
  description: string;
}

export const TIER_CONFIGS: Record<StreamerTier, TierConfig> = {
  FREE: {
    tier: "FREE",
    monthlyPriceEgp: 0,
    platformCommissionRate: DEFAULT_PLATFORM_CONFIG.commissionRates.FREE,
    label: "Free",
    description: "4% platform commission",
  },
  SILVER: {
    tier: "SILVER",
    monthlyPriceEgp: 250,
    platformCommissionRate: DEFAULT_PLATFORM_CONFIG.commissionRates.SILVER,
    label: "Silver",
    description: "3% commission · fast payout next working day",
  },
  GOLD: {
    tier: "GOLD",
    monthlyPriceEgp: 350,
    platformCommissionRate: DEFAULT_PLATFORM_CONFIG.commissionRates.GOLD,
    label: "Gold",
    description: "2% commission · instant payouts",
  },
} as const;

export function getTierConfig(tier: StreamerTier): TierConfig {
  return TIER_CONFIGS[tier];
}

export function getPlatformCommissionRate(tier: StreamerTier): number {
  return TIER_CONFIGS[tier].platformCommissionRate;
}

/** Anti-whale threshold in EGP */
export const ANTI_WHALE_THRESHOLD_EGP =
  DEFAULT_PLATFORM_CONFIG.antiWhaleThresholdEgp;

/** Minimum donation amount in EGP */
export const MIN_DONATION_AMOUNT_EGP = DEFAULT_PLATFORM_CONFIG.minDonationEgp;

/** Maximum donation amount in EGP */
export const MAX_DONATION_AMOUNT_EGP = DEFAULT_PLATFORM_CONFIG.maxDonationEgp;

/**
 * Maximum payout amount in EGP for a single PayoutRequest
 * and for the total of all PayoutRequests in a calendar day.
 */
export const MAX_PAYOUT_AMOUNT_EGP = DEFAULT_PLATFORM_CONFIG.maxPayoutEgp;

/** Minimum payout request */
export const MIN_PAYOUT_AMOUNT_EGP = DEFAULT_PLATFORM_CONFIG.minPayoutEgp;

/** Tipper ID minimum length */
export const TIPPER_ID_MIN_LENGTH = 4;

export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function validateDonationAmount(amount: number): string | null {
  if (!Number.isFinite(amount) || Number.isNaN(amount)) {
    return "Donation amount must be a valid number";
  }

  if (amount < MIN_DONATION_AMOUNT_EGP) {
    return `Minimum donation amount is ${MIN_DONATION_AMOUNT_EGP} EGP`;
  }

  if (amount > MAX_DONATION_AMOUNT_EGP) {
    return `Maximum donation amount is ${MAX_DONATION_AMOUNT_EGP} EGP`;
  }

  return null;
}

export function validatePayoutAmount(amount: number): string | null {
  if (!Number.isFinite(amount) || Number.isNaN(amount)) {
    return "Payout amount must be a valid number";
  }

  if (amount < MIN_PAYOUT_AMOUNT_EGP) {
    return `Minimum payout is ${MIN_PAYOUT_AMOUNT_EGP} EGP`;
  }

  if (amount > MAX_PAYOUT_AMOUNT_EGP) {
    return `Maximum payout request is ${MAX_PAYOUT_AMOUNT_EGP} EGP`;
  }

  return null;
}

export function validateDailyPayoutLimit(
  amount: number,
  dailyTotalSoFar: number
): string | null {
  const singleError = validatePayoutAmount(amount);
  if (singleError) return singleError;

  const projected = roundMoney(dailyTotalSoFar + amount);

  if (projected > MAX_PAYOUT_AMOUNT_EGP) {
    const remaining = roundMoney(
      Math.max(0, MAX_PAYOUT_AMOUNT_EGP - dailyTotalSoFar)
    );
    return `Daily payout limit is ${MAX_PAYOUT_AMOUNT_EGP} EGP. Remaining today: ${remaining} EGP`;
  }

  return null;
}

/** @deprecated Use calculateTipFees from lib/fees.ts */
export function calculateDonationFees(
  amount: number,
  tier: StreamerTier,
  gatewayFeeRate: number,
  feeAbsorbed: boolean
): {
  platformCommission: number;
  gatewayFee: number;
  streamerPayoutAmount: number;
} {
  const amountError = validateDonationAmount(amount);
  if (amountError) throw new Error(amountError);

  const platformCommissionRate = getPlatformCommissionRate(tier);
  const platformCommission = roundMoney(amount * platformCommissionRate);
  const gatewayFee = roundMoney(amount * gatewayFeeRate);

  const streamerPayoutAmount = feeAbsorbed
    ? roundMoney(amount - platformCommission)
    : roundMoney(amount - platformCommission - gatewayFee);

  return {
    platformCommission,
    gatewayFee,
    streamerPayoutAmount: Math.max(0, streamerPayoutAmount),
  };
}
