"use client";

import { Badge } from "@/components/ui/badge";
import { NeonButton } from "@/components/ui/neon-button";
import { formatEgpPrecise } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { useState } from "react";

type FlaggedRow = {
  id: string;
  amount: number;
  flaggedReason: string | null;
  createdAt: string;
  donor: {
    tipperId: string;
    name: string | null;
    email: string;
    isDonorVerified: boolean;
  };
  streamer: { tipperId: string; name: string | null };
};

type InstapayRow = {
  id: string;
  amount: number;
  gatewayTransactionId: string | null;
  donor: { tipperId: string; name: string | null };
  streamer: { tipperId: string };
};

export function AdminFlaggedClient({
  flagged,
  pendingInstapay,
}: {
  flagged: FlaggedRow[];
  pendingInstapay: InstapayRow[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function review(id: string, action: "approve" | "reject") {
    setBusy(id);
    setError(null);
    const res = await fetch(`/api/admin/donations/${id}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const data = (await res.json()) as { error?: string };
    setBusy(null);
    if (!res.ok) {
      setError(data.error ?? "Action failed");
      return;
    }
    router.refresh();
  }

  async function confirmInstapay(id: string) {
    setBusy(id);
    setError(null);
    const res = await fetch(`/api/admin/donations/${id}/confirm-instapay`, {
      method: "POST",
    });
    const data = (await res.json()) as { error?: string };
    setBusy(null);
    if (!res.ok) {
      setError(data.error ?? "Confirm failed");
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-8">
      {error ? <p className="text-sm text-red-300">{error}</p> : null}

      <section>
        <h2 className="mb-3 font-display text-lg text-red-300">
          Anti-whale flagged
        </h2>
        {flagged.length === 0 ? (
          <p className="text-sm text-zinc-500">No flagged donations.</p>
        ) : (
          <ul className="divide-y divide-red-500/10 rounded-xl border border-red-500/20">
            {flagged.map((d) => (
              <li
                key={d.id}
                className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-white">
                    {formatEgpPrecise(d.amount)} → @{d.streamer.tipperId}
                  </p>
                  <p className="text-xs text-zinc-500">
                    from @{d.donor.tipperId} ({d.donor.email}) ·{" "}
                    {d.donor.isDonorVerified ? (
                      <Badge variant="success">Donor verified</Badge>
                    ) : (
                      <Badge variant="warning">Needs verification</Badge>
                    )}
                  </p>
                  <p className="mt-1 text-xs text-amber-300">
                    {d.flaggedReason}
                  </p>
                </div>
                <div className="flex gap-2">
                  <NeonButton
                    size="sm"
                    disabled={busy === d.id}
                    onClick={() => void review(d.id, "approve")}
                    className="bg-emerald-600 hover:bg-emerald-500"
                  >
                    Approve
                  </NeonButton>
                  <NeonButton
                    size="sm"
                    variant="danger"
                    disabled={busy === d.id}
                    onClick={() => void review(d.id, "reject")}
                  >
                    Reject
                  </NeonButton>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 font-display text-lg text-red-300">
          Pending InstaPay
        </h2>
        {pendingInstapay.length === 0 ? (
          <p className="text-sm text-zinc-500">No pending InstaPay tips.</p>
        ) : (
          <ul className="divide-y divide-red-500/10 rounded-xl border border-red-500/20">
            {pendingInstapay.map((d) => (
              <li
                key={d.id}
                className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-white">
                    {formatEgpPrecise(d.amount)} · ref{" "}
                    <span className="font-mono text-red-300">
                      {d.gatewayTransactionId}
                    </span>
                  </p>
                  <p className="text-xs text-zinc-500">
                    @{d.donor.tipperId} → @{d.streamer.tipperId}
                  </p>
                </div>
                <NeonButton
                  size="sm"
                  disabled={busy === d.id}
                  onClick={() => void confirmInstapay(d.id)}
                >
                  Confirm receipt
                </NeonButton>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
