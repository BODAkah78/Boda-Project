import type { PaymentGateway, StreamerTier } from "@prisma/client";

export type GatewayFeeConfig = {
  percent: number;
  flatEgp: number;
};

export type PlatformConfig = {
  antiWhaleThresholdEgp: number;
  maxDonationEgp: number;
  minDonationEgp: number;
  minPayoutEgp: number;
  maxPayoutEgp: number;
  commissionRates: Record<StreamerTier, number>;
  gatewayFees: Record<PaymentGateway, GatewayFeeConfig>;
};

export const DEFAULT_PLATFORM_CONFIG: PlatformConfig = {
  antiWhaleThresholdEgp: 10_000,
  maxDonationEgp: 100_000,
  minDonationEgp: 50,
  minPayoutEgp: 50,
  maxPayoutEgp: 5_000,
  commissionRates: {
    FREE: 0.04,
    SILVER: 0.03,
    GOLD: 0.02,
  },
  gatewayFees: {
    PAYMOB: { percent: 0.025, flatEgp: 2 },
    FAWRY: { percent: 0.03, flatEgp: 0 },
    INSTAPAY: { percent: 0, flatEgp: 0 },
  },
};

export function calculateGatewayFee(
  amount: number,
  gateway: PaymentGateway,
  config: PlatformConfig = DEFAULT_PLATFORM_CONFIG
): number {
  const fee = config.gatewayFees[gateway];
  const raw = amount * fee.percent + fee.flatEgp;
  return Math.round(raw * 100) / 100;
}
