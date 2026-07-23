"use client";

import { DonationFeeCalculator } from "@/components/donations/donation-fee-calculator";
import { useT } from "@/components/i18n/locale-provider";
import { NeonButton } from "@/components/ui/neon-button";
import { calculateTipFees } from "@/lib/fees";
import { DEFAULT_PLATFORM_CONFIG } from "@/lib/settings-defaults";
import { cn, formatEgpPrecise } from "@/lib/utils";
import type { StreamerTier } from "@prisma/client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

export function ProfileTipButton({
  streamerTipperId,
  streamerId,
  streamerTier = "FREE",
  tipReady,
  disabledReason,
  isLoggedIn,
  autoOpen,
}: {
  streamerTipperId: string;
  streamerId: string;
  streamerTier?: StreamerTier;
  tipReady: boolean;
  disabledReason: string | null;
  isLoggedIn: boolean;
  autoOpen?: boolean;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("50");
  const [message, setMessage] = useState("");
  const [gateway, setGateway] = useState<"INSTAPAY" | "FAWRY" | "PAYMOB">(
    "INSTAPAY"
  );
  const [feeCovered, setFeeCovered] = useState(false);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "ok" | "error">(
    "idle"
  );
  const [error, setError] = useState<string | null>(null);
  const [okMessage, setOkMessage] = useState<string | null>(null);

  useEffect(() => {
    if (autoOpen && tipReady && isLoggedIn) setOpen(true);
  }, [autoOpen, tipReady, isLoggedIn]);

  const numericAmount = Number(amount);

  const liveFees = useMemo(() => {
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) return null;
    return calculateTipFees({
      amount: numericAmount,
      tier: streamerTier,
      gateway,
      feeCovered,
      config: DEFAULT_PLATFORM_CONFIG,
    });
  }, [numericAmount, streamerTier, gateway, feeCovered]);

  if (!isLoggedIn) {
    return (
      <Link href={`/auth/signin?callbackUrl=/${streamerTipperId}?tip=1`}>
        <NeonButton>{t("tip.signInToTip")}</NeonButton>
      </Link>
    );
  }

  if (!tipReady) {
    return (
      <div className="max-w-xs text-end">
        <NeonButton disabled variant="outline">
          {t("tip.sendTip")}
        </NeonButton>
        {disabledReason ? (
          <p className="mt-2 text-xs text-amber-300">{disabledReason}</p>
        ) : null}
      </div>
    );
  }

  async function submitTip() {
    setStatus("loading");
    setError(null);
    setOkMessage(null);
    try {
      const res = await fetch("/api/donations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          streamerId,
          amount: Number(amount),
          message,
          gateway,
          isAnonymous,
          feeCovered,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        donation?: { status?: string };
        payment?: {
          status?: string;
          instapayReference?: string;
        };
        message?: string;
      };
      if (!res.ok) {
        setError(data.error ?? "Tip failed");
        setStatus("error");
        return;
      }

      if (data.donation?.status === "FLAGGED") {
        setOkMessage(
          "Tip flagged for review (anti-whale). Complete donor verification in your dashboard."
        );
      } else if (data.payment?.instapayReference) {
        setOkMessage(
          `InstaPay reference: ${data.payment.instapayReference}. Transfer then wait for admin confirmation.`
        );
      } else if (data.payment?.status === "COMPLETED") {
        setOkMessage("Tip completed successfully!");
      } else {
        setOkMessage("Tip created.");
      }

      setStatus("ok");
      setOpen(false);
    } catch {
      setError("Network error");
      setStatus("error");
    }
  }

  return (
    <div className="relative">
      <NeonButton onClick={() => setOpen((v) => !v)}>
        {t("tip.sendTip")}
      </NeonButton>
      {okMessage ? (
        <p className="mt-2 max-w-xs text-xs text-emerald-300">{okMessage}</p>
      ) : null}
      {open ? (
        <div className="fixed inset-0 m-auto z-[100] h-fit max-h-[90vh] w-[95vw] sm:w-[28rem] flex flex-col overflow-y-auto rounded-2xl border border-purple-500/30 bg-[#09090b] p-6 shadow-[0_0_0_100vw_rgba(0,0,0,0.85)]">
        <button onClick={() => setOpen(false)} type="button" className="absolute top-4 end-4 text-zinc-400 hover:text-white text-3xl leading-none">&times;</button>
          <div>
            <label className="block text-xs text-zinc-400">
              {t("tip.amount")}
            </label>
            <input
              type="number"
              min={50}
              max={100000}
              step="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="mt-1 w-full rounded-lg border border-neon/25 bg-black/40 px-3 py-2 text-white outline-none transition focus:border-neon focus:shadow-[0_0_12px_rgba(168,85,247,0.35)]"
            />
          </div>

          <div>
            <label className="block text-xs text-zinc-400">
              {t("tip.gateway")}
            </label>
            <select
              value={gateway}
              onChange={(e) =>
                setGateway(e.target.value as "INSTAPAY" | "FAWRY" | "PAYMOB")
              }
              className="mt-1 w-full rounded-lg border border-neon/25 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-neon"
            >
              <option value="INSTAPAY">{t("tip.instapay")}</option>
              <option value="FAWRY">{t("tip.vodafoneCash")}</option>
              <option value="PAYMOB">{t("tip.meeza")}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-zinc-400">
              {t("tip.message")}
            </label>
            <textarea
              value={message}
              maxLength={200}
              onChange={(e) => setMessage(e.target.value)}
              className="mt-1 w-full resize-none rounded-lg border border-neon/25 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-neon"
              rows={2}
            />
          </div>

          {/* Cover Platform Fee — bilingual + neon toggle */}
          <button
            type="button"
            role="switch"
            aria-checked={feeCovered}
            onClick={() => setFeeCovered((v) => !v)}
            className={cn(
              "flex w-full items-start gap-3 rounded-lg border px-3 py-2.5 text-start text-xs transition",
              feeCovered
                ? "border-[#A855F7]/70 bg-[#A855F7]/15 text-[#A855F7] shadow-[0_0_18px_rgba(168,85,247,0.4)]"
                : "border-neon/25 bg-black/40 text-zinc-300 hover:border-[#A855F7]/45"
            )}
          >
            <span
              className={cn(
                "relative mt-0.5 inline-flex h-5 w-9 shrink-0 rounded-full transition",
                feeCovered
                  ? "bg-[#A855F7] shadow-[0_0_10px_rgba(168,85,247,0.7)]"
                  : "bg-zinc-700"
              )}
            >
              <span
                className={cn(
                  "absolute top-0.5 h-4 w-4 rounded-full bg-white transition",
                  feeCovered ? "start-4" : "start-0.5"
                )}
              />
            </span>
            <span className="leading-snug font-medium whitespace-normal break-words text-start w-full">{t("tip.coverFee")}</span>
          </button>

          {liveFees ? (
            <p className="rounded-md border border-[#A855F7]/40 bg-black/50 px-3 py-2 font-display text-sm font-semibold text-[#A855F7] shadow-[0_0_14px_rgba(168,85,247,0.25)]">
              {t("tip.totalToPay")}: {formatEgpPrecise(liveFees.donorPays)}
            </p>
          ) : null}

          <label className="flex items-center gap-2 text-xs text-zinc-300">
            <input
              type="checkbox"
              checked={isAnonymous}
              onChange={(e) => setIsAnonymous(e.target.checked)}
              className="accent-[#A855F7]"
            />
            {t("tip.anonymous")}
          </label>

          <DonationFeeCalculator
            amount={numericAmount}
            tier={streamerTier}
            gateway={gateway}
            feeCovered={feeCovered}
          />

          {error ? <p className="text-xs text-red-300">{error}</p> : null}

          <div className="flex gap-2">
            <NeonButton
              size="sm"
              className="flex-1"
              isLoading={status === "loading"}
              onClick={() => void submitTip()}
            >
              {t("tip.confirm")}
            </NeonButton>
            <NeonButton size="sm" variant="ghost" onClick={() => setOpen(false)}>
              {t("tip.cancel")}
            </NeonButton>
          </div>
        </div>
      ) : null}
    </div>
  );
}