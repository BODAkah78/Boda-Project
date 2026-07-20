"use client";

import { formatEgpPrecise } from "@/lib/utils";
import { useRouter } from "next/navigation";

type Row = {
  id: string;
  type: string;
  amount: number;
  description: string | null;
  balanceBefore: number;
  balanceAfter: number;
  createdAt: string;
  userId: string | null;
  streamerId: string | null;
};

export function AdminLedgerClient({
  rows,
  typeFilter,
}: {
  rows: Row[];
  typeFilter: string;
}) {
  const router = useRouter();

  function exportCsv() {
    const header = [
      "id",
      "type",
      "amount",
      "balanceBefore",
      "balanceAfter",
      "description",
      "createdAt",
    ];
    const lines = [
      header.join(","),
      ...rows.map((r) =>
        [
          r.id,
          r.type,
          r.amount,
          r.balanceBefore,
          r.balanceAfter,
          JSON.stringify(r.description ?? ""),
          r.createdAt,
        ].join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tipper-ledger-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <select
          value={typeFilter}
          onChange={(e) =>
            router.push(
              e.target.value
                ? `/admin/ledger?type=${e.target.value}`
                : "/admin/ledger"
            )
          }
          className="rounded-lg border border-red-500/30 bg-black/40 px-3 py-2 text-sm text-white"
        >
          <option value="">All types</option>
          <option value="DONATION">DONATION</option>
          <option value="PLATFORM_COMMISSION">PLATFORM_COMMISSION</option>
          <option value="GATEWAY_FEE">GATEWAY_FEE</option>
          <option value="PAYOUT">PAYOUT</option>
          <option value="REFUND">REFUND</option>
        </select>
        <button
          type="button"
          onClick={exportCsv}
          className="rounded-lg border border-red-500/40 px-3 py-2 text-sm text-red-200 hover:bg-red-500/10"
        >
          Export CSV
        </button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-red-500/20">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-black/50 text-xs uppercase text-zinc-500">
            <tr>
              <th className="px-3 py-2">Type</th>
              <th className="px-3 py-2">Amount</th>
              <th className="px-3 py-2">Balances</th>
              <th className="px-3 py-2">Description</th>
              <th className="px-3 py-2">When</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-red-500/10">
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-white/5">
                <td className="px-3 py-2 text-red-200">{r.type}</td>
                <td className="px-3 py-2 text-emerald-400">
                  {formatEgpPrecise(r.amount)}
                </td>
                <td className="px-3 py-2 text-xs text-zinc-400">
                  {r.balanceBefore} → {r.balanceAfter}
                </td>
                <td className="max-w-xs truncate px-3 py-2 text-zinc-300">
                  {r.description}
                </td>
                <td className="px-3 py-2 text-xs text-zinc-500">
                  {new Date(r.createdAt).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
