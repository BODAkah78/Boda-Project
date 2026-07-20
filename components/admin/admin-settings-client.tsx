"use client";

import { NeonButton } from "@/components/ui/neon-button";
import type { PlatformConfig } from "@/lib/settings";
import { useState } from "react";

const fieldClass =
  "w-full rounded-lg border border-red-500/35 bg-black/45 px-3 py-2 text-white outline-none focus:border-red-400";

export function AdminSettingsClient({ initial }: { initial: PlatformConfig }) {
  const [config, setConfig] = useState(initial);
  const [msg, setMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    setMsg(null);
    const res = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ config }),
    });
    setSaving(false);
    setMsg(res.ok ? "Saved." : "Save failed.");
  }

  return (
    <div className="max-w-xl space-y-6 rounded-xl border border-red-500/20 bg-black/40 p-5">
      <Field label="Anti-whale threshold (EGP)">
        <input
          type="number"
          value={config.antiWhaleThresholdEgp}
          onChange={(e) =>
            setConfig({
              ...config,
              antiWhaleThresholdEgp: Number(e.target.value),
            })
          }
          className={fieldClass}
        />
      </Field>
      <Field label="Max donation (EGP)">
        <input
          type="number"
          value={config.maxDonationEgp}
          onChange={(e) =>
            setConfig({ ...config, maxDonationEgp: Number(e.target.value) })
          }
          className={fieldClass}
        />
      </Field>

      <div className="grid gap-3 sm:grid-cols-3">
        {(["FREE", "SILVER", "GOLD"] as const).map((tier) => (
          <Field key={tier} label={`${tier} commission %`}>
            <input
              type="number"
              step="0.01"
              value={config.commissionRates[tier] * 100}
              onChange={(e) =>
                setConfig({
                  ...config,
                  commissionRates: {
                    ...config.commissionRates,
                    [tier]: Number(e.target.value) / 100,
                  },
                })
              }
              className={fieldClass}
            />
          </Field>
        ))}
      </div>

      {(["PAYMOB", "FAWRY", "INSTAPAY"] as const).map((gw) => (
        <div key={gw} className="grid gap-3 sm:grid-cols-2">
          <Field label={`${gw} percent %`}>
            <input
              type="number"
              step="0.01"
              value={config.gatewayFees[gw].percent * 100}
              onChange={(e) =>
                setConfig({
                  ...config,
                  gatewayFees: {
                    ...config.gatewayFees,
                    [gw]: {
                      ...config.gatewayFees[gw],
                      percent: Number(e.target.value) / 100,
                    },
                  },
                })
              }
              className={fieldClass}
            />
          </Field>
          <Field label={`${gw} flat EGP`}>
            <input
              type="number"
              step="0.01"
              value={config.gatewayFees[gw].flatEgp}
              onChange={(e) =>
                setConfig({
                  ...config,
                  gatewayFees: {
                    ...config.gatewayFees,
                    [gw]: {
                      ...config.gatewayFees[gw],
                      flatEgp: Number(e.target.value),
                    },
                  },
                })
              }
              className={fieldClass}
            />
          </Field>
        </div>
      ))}

      {msg ? <p className="text-sm text-red-200">{msg}</p> : null}
      <NeonButton
        onClick={() => void save()}
        isLoading={saving}
        className="bg-red-600 hover:bg-red-500"
      >
        Save settings
      </NeonButton>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-sm text-zinc-300">
      <span className="mb-1 block">{label}</span>
      {children}
    </label>
  );
}
