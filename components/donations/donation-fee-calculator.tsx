"use client";

import { useT } from "@/components/i18n/locale-provider";
import { calculateTipFees } from "@/lib/fees";
import { DEFAULT_PLATFORM_CONFIG } from "@/lib/settings-defaults";
import type { PaymentGateway, StreamerTier } from "@prisma/client";
import { formatEgpPrecise } from "@/lib/utils";

export function DonationFeeCalculator({
  amount,
  tier,
  gateway,
  feeCovered,
}: {
  amount: number;
  tier: StreamerTier;
  gateway: PaymentGateway;
  feeCovered: boolean;
}) {
  const t = useT();

  if (!Number.isFinite(amount) || amount <= 0) {
    return (
      <p className="text-xs text-zinc-500">{t("tip.enterAmount")}</p>
    );
  }

  const fees = calculateTipFees({
    amount,
    tier,
    gateway,
    feeCovered,
    config: DEFAULT_PLATFORM_CONFIG,
  });

  const commissionPct = Math.round(fees.platformCommissionRate * 100);

  return (
    <div className="space-y-1.5 rounded-lg border border-[#A855F7]/30 bg-black/50 px-3 py-2.5 text-xs text-zinc-300 shadow-[0_0_12px_rgba(168,85,247,0.15)]">
      <p>
        {t("tip.tipAmount")}:{" "}
        <span className="text-zinc-200">{formatEgpPrecise(amount)}</span>
      </p>
      <p>
        {t("tip.platformFee")} ({commissionPct}% · {tier}):{" "}
        <span className="text-zinc-400">
          {formatEgpPrecise(fees.platformCommission)}{" "}
          ({feeCovered ? t("tip.coveredByYou") : t("tip.fromStreamer")})
        </span>
      </p>
      <p>
        {t("tip.streamerReceives")}:{" "}
        <span className="font-semibold text-emerald-400">
          {formatEgpPrecise(fees.streamerPayoutAmount)}
          {feeCovered ? " (100%)" : ""}
        </span>
      </p>
      <p className="border-t border-[#A855F7]/25 pt-1.5 font-display text-sm font-semibold text-[#A855F7]">
        {t("tip.totalToPay")}: {formatEgpPrecise(fees.donorPays)}
      </p>
    </div>
  );
}
