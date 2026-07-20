"use client";

import { Badge } from "@/components/ui/badge";
import { NeonButton } from "@/components/ui/neon-button";
import { TIER_CONFIGS } from "@/lib/tiers";
import { cn } from "@/lib/utils";
import type { StreamerTier } from "@prisma/client";
import { Check, Crown, Sparkles, Zap } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

const PLANS: {
  tier: StreamerTier;
  highlight: boolean;
  features: string[];
  cta: string;
  icon: "check" | "zap" | "crown";
}[] = [
  {
    tier: "FREE",
    highlight: false,
    cta: "Switch to Free",
    icon: "check",
    features: [
      "Accept tips in EGP",
      "4% platform commission",
      "Standard payout schedule",
      "Public streamer profile",
    ],
  },
  {
    tier: "SILVER",
    highlight: true,
    cta: "Subscribe to Silver",
    icon: "zap",
    features: [
      "Everything in Free",
      "3% platform commission",
      "Fast payout (next working day)",
      "Priority tip alerts & TTS",
      "Silver badge on profile",
    ],
  },
  {
    tier: "GOLD",
    highlight: true,
    cta: "Subscribe to Gold",
    icon: "crown",
    features: [
      "Everything in Silver",
      "2% platform commission",
      "Instant payouts",
      "Highest priority support",
      "Gold badge on profile",
    ],
  },
];

export function SubscriptionTiers({
  currentTier,
}: {
  currentTier: StreamerTier;
}) {
  const router = useRouter();
  const [loadingTier, setLoadingTier] = useState<StreamerTier | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function selectTier(tier: StreamerTier) {
    setLoadingTier(tier);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch("/api/streamer/subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tier }),
      });
      const data = (await res.json()) as {
        error?: string;
        message?: string;
      };
      if (!res.ok) {
        setError(data.error ?? "Could not update subscription");
        return;
      }
      setMessage(data.message ?? "Subscription updated.");
      router.refresh();
    } catch {
      setError("Network error — try again");
    } finally {
      setLoadingTier(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="text-center sm:text-left">
        <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-neon">
          Subscription & Billing
        </p>
        <h2 className="mt-2 font-display text-2xl font-bold text-white sm:text-3xl">
          Choose your Tipper tier
        </h2>
        <p className="mt-2 max-w-xl text-sm text-zinc-400">
          Current tier:{" "}
          <span className="font-semibold text-neon">{currentTier}</span>
          {" · "}
          Commission{" "}
          {Math.round(TIER_CONFIGS[currentTier].platformCommissionRate * 100)}%
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {PLANS.map((plan) => {
          const config = TIER_CONFIGS[plan.tier];
          const isCurrent = currentTier === plan.tier;
          const commissionPct = Math.round(
            config.platformCommissionRate * 100
          );

          return (
            <div
              key={plan.tier}
              className={cn(
                "relative flex flex-col rounded-2xl border bg-zinc-950/80 p-6 transition",
                plan.highlight
                  ? "border-neon shadow-[0_0_32px_rgba(168,85,247,0.35)]"
                  : "border-zinc-800 hover:border-zinc-700"
              )}
            >
              {plan.tier === "GOLD" ? (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <Badge variant="neon" className="shadow-neon-sm">
                    <Crown className="mr-1 h-3 w-3" />
                    Best value
                  </Badge>
                </div>
              ) : plan.tier === "SILVER" ? (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <Badge variant="neon" className="shadow-neon-sm">
                    <Sparkles className="mr-1 h-3 w-3" />
                    Popular
                  </Badge>
                </div>
              ) : (
                <Badge variant="default" className="mb-3 w-fit">
                  Free
                </Badge>
              )}

              <div className={cn(plan.highlight && "mt-2")}>
                <h3 className="font-display text-xl font-bold text-white">
                  {config.label}
                </h3>
                <div className="mt-3 flex items-baseline gap-1">
                  <span
                    className={cn(
                      "font-display text-4xl font-bold",
                      plan.highlight
                        ? "text-neon text-neon-glow"
                        : "text-white"
                    )}
                  >
                    {config.monthlyPriceEgp === 0
                      ? "0 EGP"
                      : `${config.monthlyPriceEgp} EGP`}
                  </span>
                  <span className="text-sm text-zinc-500">/month</span>
                </div>
                <p className="mt-2 text-sm text-zinc-400">
                  Platform commission:{" "}
                  <span
                    className={
                      plan.highlight ? "font-semibold text-neon" : "text-zinc-200"
                    }
                  >
                    {commissionPct}%
                  </span>
                </p>
              </div>

              <ul className="mt-6 flex-1 space-y-3">
                {plan.features.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-2 text-sm text-zinc-300"
                  >
                    <Check
                      className={cn(
                        "mt-0.5 h-4 w-4 shrink-0",
                        plan.highlight ? "text-neon" : "text-zinc-500"
                      )}
                    />
                    {feature}
                  </li>
                ))}
              </ul>

              <div className="mt-8">
                {isCurrent ? (
                  <NeonButton variant="outline" className="w-full" disabled>
                    Current plan
                  </NeonButton>
                ) : plan.highlight ? (
                  <NeonButton
                    className="w-full"
                    isLoading={loadingTier === plan.tier}
                    onClick={() => void selectTier(plan.tier)}
                  >
                    {plan.icon === "crown" ? (
                      <Crown className="mr-1.5 h-4 w-4" />
                    ) : (
                      <Zap className="mr-1.5 h-4 w-4" />
                    )}
                    {plan.cta}
                  </NeonButton>
                ) : (
                  <NeonButton
                    variant="outline"
                    className="w-full"
                    isLoading={loadingTier === plan.tier}
                    onClick={() => void selectTier(plan.tier)}
                  >
                    {plan.cta}
                  </NeonButton>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {message ? (
        <p className="text-center text-sm text-emerald-300 sm:text-left">
          {message}
        </p>
      ) : null}
      {error ? (
        <p className="text-center text-sm text-red-300 sm:text-left">{error}</p>
      ) : null}

      <p className="text-xs text-zinc-600">
        Payment is mocked — Subscribe updates{" "}
        <code className="text-zinc-500">StreamerProfile.tier</code> to FREE,
        SILVER, or GOLD without a real charge.
      </p>
    </div>
  );
}
