"use client";

import { NeonButton } from "@/components/ui/neon-button";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Row = {
  id: string;
  idImageUrl: string;
  createdAt: string;
  donor: {
    tipperId: string;
    name: string | null;
    email: string;
  };
};

export function AdminVerificationsClient({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  async function act(id: string, action: "approve" | "reject") {
    setBusy(id);
    await fetch(`/api/admin/verifications/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    setBusy(null);
    router.refresh();
  }

  if (rows.length === 0) {
    return <p className="text-sm text-zinc-500">No pending verifications.</p>;
  }

  return (
    <ul className="divide-y divide-red-500/10 rounded-xl border border-red-500/20">
      {rows.map((row) => (
        <li
          key={row.id}
          className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <p className="text-white">
              @{row.donor.tipperId} · {row.donor.email}
            </p>
            <a
              href={row.idImageUrl}
              target="_blank"
              rel="noreferrer"
              className="text-sm text-red-300 hover:underline"
            >
              Open ID image
            </a>
          </div>
          <div className="flex gap-2">
            <NeonButton
              size="sm"
              disabled={busy === row.id}
              onClick={() => void act(row.id, "approve")}
              className="bg-emerald-600"
            >
              Approve
            </NeonButton>
            <NeonButton
              size="sm"
              variant="danger"
              disabled={busy === row.id}
              onClick={() => void act(row.id, "reject")}
            >
              Reject
            </NeonButton>
          </div>
        </li>
      ))}
    </ul>
  );
}
