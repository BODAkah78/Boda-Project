"use client";

import { NeonButton } from "@/components/ui/neon-button";
import { formatEgpPrecise } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Row = {
  id: string;
  amount: number;
  scheduledDate: string;
  streamer: {
    totalEarnings: number;
    tier: string;
    user: { tipperId: string; name: string | null; email: string };
  };
};

export function AdminPayoutsClient({
  rows,
  workingDay,
}: {
  rows: Row[];
  workingDay: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function process(id: string) {
    setBusy(id);
    setError(null);
    const res = await fetch(`/api/admin/payouts/${id}/process`, {
      method: "POST",
    });
    const data = (await res.json()) as { error?: string };
    setBusy(null);
    if (!res.ok) {
      setError(data.error ?? "Failed");
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {error ? <p className="text-sm text-red-300">{error}</p> : null}
      {!workingDay ? (
        <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          Processing is blocked today (no Fridays / inactive schedule days).
        </p>
      ) : null}
      {rows.length === 0 ? (
        <p className="text-sm text-zinc-500">No pending payouts.</p>
      ) : (
        <ul className="divide-y divide-red-500/10 rounded-xl border border-red-500/20">
          {rows.map((r) => (
            <li
              key={r.id}
              className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-white">
                  @{r.streamer.user.tipperId} · {formatEgpPrecise(r.amount)}
                </p>
                <p className="text-xs text-zinc-500">
                  Tier {r.streamer.tier} · scheduled{" "}
                  {new Date(r.scheduledDate).toLocaleDateString()} · balance{" "}
                  {formatEgpPrecise(r.streamer.totalEarnings)}
                </p>
              </div>
              <NeonButton
                size="sm"
                disabled={!workingDay || busy === r.id}
                onClick={() => void process(r.id)}
                className="bg-emerald-600"
              >
                Process Payout
              </NeonButton>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
