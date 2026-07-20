"use client";

import { Card } from "@/components/ui/card";
import { NeonButton } from "@/components/ui/neon-button";
import type { PaymentMethodsFormValues } from "@/lib/payment-methods";
import { cn } from "@/lib/utils";
import { useState } from "react";

const fieldClass =
  "w-full rounded-lg border border-neon/25 bg-black/40 px-3.5 py-2.5 text-white outline-none transition focus:border-neon focus:ring-2 focus:ring-neon/40 focus:shadow-[0_0_16px_rgba(168,85,247,0.35)]";

export type PaymentSettingsPurpose = "payout" | "tipping";

const COPY: Record<
  PaymentSettingsPurpose,
  { title: string; description: string; success: string }
> = {
  payout: {
    title: "Payout Methods",
    description:
      "Where Tipper sends your earnings. Saved with AES-256-GCM encryption.",
    success: "Payout methods saved successfully.",
  },
  tipping: {
    title: "Payment Methods",
    description:
      "Save your wallets for faster tipping. Saved with AES-256-GCM encryption.",
    success: "Payment methods saved successfully.",
  },
};

export function PaymentSettingsForm({
  purpose,
  initialValues,
  className,
  title,
  description,
}: {
  purpose: PaymentSettingsPurpose;
  initialValues: PaymentMethodsFormValues;
  className?: string;
  title?: string;
  description?: string;
}) {
  const copy = COPY[purpose];
  const [vodafoneCash, setVodafoneCash] = useState(initialValues.vodafoneCash);
  const [instapayAddress, setInstapayAddress] = useState(
    initialValues.instapayAddress
  );
  const [meezaCardNumber, setMeezaCardNumber] = useState(
    initialValues.meezaCardNumber
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);
  const [saving, setSaving] = useState(false);

  async function onSave() {
    setSaving(true);
    setMessage(null);
    setIsError(false);
    setFieldErrors({});

    try {
      const res = await fetch("/api/payment-methods", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          purpose,
          methods: {
            vodafoneCash: vodafoneCash.trim(),
            instapayAddress: instapayAddress.trim(),
            meezaCardNumber: meezaCardNumber.replace(/\s+/g, ""),
          },
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        issues?: Record<string, string[] | undefined>;
        methods?: PaymentMethodsFormValues;
      };

      if (!res.ok) {
        setIsError(true);
        if (data.issues) {
          const next: Record<string, string> = {};
          for (const [key, msgs] of Object.entries(data.issues)) {
            if (msgs?.[0]) next[key] = msgs[0];
          }
          setFieldErrors(next);
        }
        setMessage(data.error ?? "Failed to save payment methods");
        return;
      }

      if (data.methods) {
        setVodafoneCash(data.methods.vodafoneCash);
        setInstapayAddress(data.methods.instapayAddress);
        setMeezaCardNumber(data.methods.meezaCardNumber);
      }

      setMessage(copy.success);
    } catch {
      setIsError(true);
      setMessage("Network error — please try again");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card glow className={cn("space-y-5", className)}>
      <div>
        <h3 className="font-display text-lg font-semibold text-white">
          {title ?? copy.title}
        </h3>
        <p className="mt-1 text-sm text-zinc-400">
          {description ?? copy.description}
        </p>
      </div>

      <Field
        label="Vodafone Cash Number"
        hint="Egyptian mobile — e.g. 01012345678"
        error={fieldErrors.vodafoneCash}
      >
        <input
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          placeholder="01xxxxxxxxx"
          value={vodafoneCash}
          onChange={(e) => setVodafoneCash(e.target.value)}
          className={fieldClass}
          dir="ltr"
        />
      </Field>

      <Field
        label="InstaPay Address (IPA)"
        hint="e.g. yourname@instapay"
        error={fieldErrors.instapayAddress}
      >
        <input
          type="text"
          autoComplete="off"
          placeholder="yourname@instapay"
          value={instapayAddress}
          onChange={(e) => setInstapayAddress(e.target.value)}
          className={fieldClass}
          dir="ltr"
        />
      </Field>

      <Field
        label="Meeza Card Number"
        hint="16-digit Meeza card number"
        error={fieldErrors.meezaCardNumber}
      >
        <input
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder="XXXX XXXX XXXX XXXX"
          value={meezaCardNumber}
          onChange={(e) => setMeezaCardNumber(e.target.value)}
          className={fieldClass}
          dir="ltr"
        />
      </Field>

      {message ? (
        <p
          className={cn(
            "text-sm",
            isError ? "text-red-300" : "text-emerald-300"
          )}
        >
          {message}
        </p>
      ) : null}

      <NeonButton
        type="button"
        onClick={() => void onSave()}
        isLoading={saving}
        className="w-full sm:w-auto"
      >
        Save Payment Methods
      </NeonButton>
    </Card>
  );
}

function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-sm text-zinc-300">{label}</label>
      {children}
      {error ? (
        <p className="mt-1 text-xs text-red-300">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-xs text-zinc-500">{hint}</p>
      ) : null}
    </div>
  );
}
