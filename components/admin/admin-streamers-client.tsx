"use client";

import { Avatar } from "@/components/ui/avatar";
import { Badge, tierBadgeVariant } from "@/components/ui/badge";
import { NeonButton } from "@/components/ui/neon-button";
import { formatEgp } from "@/lib/utils";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Row = {
  id: string;
  tipperId: string;
  name: string | null;
  email: string;
  image: string | null;
  kycStatus: string;
  isBanned: boolean;
  banReason: string | null;
  streamerProfile: {
    tier: "FREE" | "SILVER" | "GOLD";
    totalEarnings: number;
    id: string;
  } | null;
  nationalIdDocuments: {
    id: string;
    imageUrl: string;
    status: string;
    createdAt: Date | string;
  }[];
};

export function AdminStreamersClient({
  initial,
  filters,
}: {
  initial: Row[];
  filters: { q: string; tier: string; kyc: string; banned: string };
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  function applyFilters(next: Partial<typeof filters>) {
    const params = new URLSearchParams();
    const merged = { ...filters, ...next };
    if (merged.q) params.set("q", merged.q);
    if (merged.tier) params.set("tier", merged.tier);
    if (merged.kyc) params.set("kyc", merged.kyc);
    if (merged.banned) params.set("banned", merged.banned);
    router.push(`/admin/streamers?${params.toString()}`);
  }

  async function setTier(id: string, tier: string) {
    setBusy(id);
    setMsg(null);
    const res = await fetch(`/api/admin/streamers/${id}/tier`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tier }),
    });
    setBusy(null);
    if (!res.ok) {
      setMsg("Failed to set tier");
      return;
    }
    router.refresh();
  }

  async function toggleBan(id: string, banned: boolean) {
    const reason = banned
      ? window.prompt("Ban reason") || "Banned by admin"
      : undefined;
    setBusy(id);
    const res = await fetch(`/api/admin/streamers/${id}/ban`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ banned, reason }),
    });
    setBusy(null);
    if (!res.ok) {
      setMsg("Ban action failed");
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <input
          defaultValue={filters.q}
          placeholder="Search…"
          className="rounded-lg border border-red-500/30 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-red-400"
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              applyFilters({ q: (e.target as HTMLInputElement).value });
            }
          }}
        />
        <select
          value={filters.tier}
          onChange={(e) => applyFilters({ tier: e.target.value })}
          className="rounded-lg border border-red-500/30 bg-black/40 px-3 py-2 text-sm text-white"
        >
          <option value="">All tiers</option>
          <option value="FREE">FREE</option>
          <option value="SILVER">SILVER</option>
          <option value="GOLD">GOLD</option>
        </select>
        <select
          value={filters.kyc}
          onChange={(e) => applyFilters({ kyc: e.target.value })}
          className="rounded-lg border border-red-500/30 bg-black/40 px-3 py-2 text-sm text-white"
        >
          <option value="">All KYC</option>
          <option value="VERIFIED">VERIFIED</option>
          <option value="PENDING">PENDING</option>
          <option value="NOT_SUBMITTED">NOT_SUBMITTED</option>
          <option value="REJECTED">REJECTED</option>
        </select>
        <select
          value={filters.banned}
          onChange={(e) => applyFilters({ banned: e.target.value })}
          className="rounded-lg border border-red-500/30 bg-black/40 px-3 py-2 text-sm text-white"
        >
          <option value="">Ban status</option>
          <option value="0">Active</option>
          <option value="1">Banned</option>
        </select>
      </div>

      {msg ? <p className="text-sm text-red-300">{msg}</p> : null}

      <div className="overflow-hidden rounded-xl border border-red-500/20">
        <ul className="divide-y divide-red-500/10">
          {initial.map((s) => (
            <li
              key={s.id}
              className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-3">
                <Avatar src={s.image} name={s.name} ring={!s.isBanned} />
                <div>
                  <Link
                    href={`/${s.tipperId}`}
                    className="font-medium text-white hover:text-red-300"
                  >
                    @{s.tipperId}
                  </Link>
                  <p className="text-xs text-zinc-500">{s.email}</p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {s.streamerProfile ? (
                      <Badge variant={tierBadgeVariant(s.streamerProfile.tier)}>
                        {s.streamerProfile.tier}
                      </Badge>
                    ) : null}
                    <Badge variant="default">{s.kycStatus}</Badge>
                    {s.isBanned ? (
                      <Badge variant="danger">BANNED</Badge>
                    ) : null}
                  </div>
                  <p className="mt-1 text-xs text-emerald-400">
                    {formatEgp(s.streamerProfile?.totalEarnings ?? 0)}
                  </p>
                  {s.nationalIdDocuments[0] ? (
                    <a
                      href={s.nationalIdDocuments[0].imageUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-red-300 hover:underline"
                    >
                      View KYC doc ({s.nationalIdDocuments[0].status})
                    </a>
                  ) : (
                    <p className="text-xs text-zinc-600">No KYC docs</p>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {(["FREE", "SILVER", "GOLD"] as const).map((tier) => (
                  <NeonButton
                    key={tier}
                    size="sm"
                    variant="outline"
                    disabled={busy === s.id}
                    onClick={() => void setTier(s.id, tier)}
                    className="border-red-500/40 text-red-200 hover:bg-red-500/10"
                  >
                    {tier}
                  </NeonButton>
                ))}
                <NeonButton
                  size="sm"
                  variant="danger"
                  disabled={busy === s.id}
                  onClick={() => void toggleBan(s.id, !s.isBanned)}
                >
                  {s.isBanned ? "Unban" : "Ban"}
                </NeonButton>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
