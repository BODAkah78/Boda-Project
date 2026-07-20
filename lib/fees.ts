import type { PaymentGateway, StreamerTier } from "@prisma/client";
import {
  calculateGatewayFee,
  DEFAULT_PLATFORM_CONFIG,
  type PlatformConfig,
} from "@/lib/settings-defaults";

export type DonationFeeBreakdown = {
  amount: number;
  platformCommissionRate: number;
  platformCommission: number;
  gatewayFee: number;
  /** @deprecated Use feeCovered — donor covers platform commission */
  absorbFees: boolean;
  feeCovered: boolean;
  donorPays: number;
  streamerPayoutAmount: number;
};

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Tipper platform-fee cover math (EGP):
 * - FREE 4% / SILVER 3% / GOLD 2%
 * - feeCovered=false: donor pays `amount`; streamer gets `amount - commission`
 * - feeCovered=true:  donor pays `amount + commission`; streamer gets `amount` (100%)
 *
 * Gateway fee is still computed for ledger, but does not change the cover-platform-fee totals.
 */
export function calculateTipFees(params: {
  amount: number;
  tier: StreamerTier;
  gateway: PaymentGateway;
  /** Cover platform commission (streamer receives 100% of tip) */
  feeCovered?: boolean;
  /** @deprecated Alias of feeCovered */
  absorbFees?: boolean;
  config?: PlatformConfig;
}): DonationFeeBreakdown {
  const config = params.config ?? DEFAULT_PLATFORM_CONFIG;
  const feeCovered = Boolean(params.feeCovered ?? params.absorbFees ?? false);
  const rate = config.commissionRates[params.tier];
  const platformCommission = roundMoney(params.amount * rate);
  const gatewayFee = calculateGatewayFee(params.amount, params.gateway, config);

  const streamerPayoutAmount = feeCovered
    ? roundMoney(params.amount)
    : roundMoney(params.amount - platformCommission);

  const donorPays = feeCovered
    ? roundMoney(params.amount + platformCommission)
    : params.amount;

  return {
    amount: params.amount,
    platformCommissionRate: rate,
    platformCommission,
    gatewayFee,
    absorbFees: feeCovered,
    feeCovered,
    donorPays,
    streamerPayoutAmount: Math.max(0, streamerPayoutAmount),
  };
}
