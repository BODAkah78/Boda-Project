import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { formatEgp } from "@/lib/utils";
import { cn } from "@/lib/utils";
import Link from "next/link";

export interface LeaderboardRow {
  rank: number;
  tipperId: string;
  name: string | null;
  image: string | null;
  amount: number;
  customBadge?: string | null;
}

const rankStyles: Record<number, string> = {
  1: "border-amber-400/60 shadow-gold bg-amber-400/5",
  2: "border-slate-300/50 shadow-silver bg-slate-300/5",
  3: "border-orange-400/50 shadow-bronze bg-orange-400/5",
};

export function LeaderboardTable({
  rows,
  amountLabel = "Total",
  emptyMessage = "No entries yet.",
}: {
  rows: LeaderboardRow[];
  amountLabel?: string;
  emptyMessage?: string;
}) {
  if (rows.length === 0) {
    return (
      <div className="rounded-2xl border border-neon/20 bg-card-bg/60 px-6 py-16 text-center text-zinc-400">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-neon/20">
      <div className="hidden grid-cols-[64px_1fr_140px] gap-4 border-b border-neon/15 bg-black/40 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500 sm:grid">
        <span>Rank</span>
        <span>User</span>
        <span className="text-right">{amountLabel}</span>
      </div>
      <ul className="divide-y divide-neon/10">
        {rows.map((row) => (
          <li
            key={`${row.rank}-${row.tipperId}`}
            className={cn(
              "grid grid-cols-[48px_1fr_auto] items-center gap-3 px-4 py-3 transition hover:bg-neon/5 sm:grid-cols-[64px_1fr_140px] sm:gap-4",
              rankStyles[row.rank] ?? "bg-card-bg/40"
            )}
          >
            <span
              className={cn(
                "font-display text-lg font-bold",
                row.rank === 1 && "text-amber-300",
                row.rank === 2 && "text-slate-200",
                row.rank === 3 && "text-orange-300",
                row.rank > 3 && "text-zinc-500"
              )}
            >
              #{row.rank}
            </span>
            <Link
              href={`/${row.tipperId}`}
              className="flex min-w-0 items-center gap-3 hover:opacity-90"
            >
              <Avatar src={row.image} name={row.name} size="md" ring={row.rank <= 3} />
              <div className="min-w-0">
                <p className="truncate font-medium text-white">
                  {row.name || row.tipperId}
                </p>
                <p className="truncate text-sm text-neon">@{row.tipperId}</p>
                {row.customBadge ? (
                  <Badge variant="neon" className="mt-1">
                    {row.customBadge}
                  </Badge>
                ) : null}
              </div>
            </Link>
            <p className="text-right font-display font-semibold text-neon">
              {formatEgp(row.amount)}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
