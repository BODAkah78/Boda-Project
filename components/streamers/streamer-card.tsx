import { Avatar } from "@/components/ui/avatar";
import { Badge, tierBadgeVariant } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { NeonButton } from "@/components/ui/neon-button";
import type { StreamerCardData } from "@/lib/streamers";
import { formatEgp } from "@/lib/utils";
import Link from "next/link";

export function StreamerCard({ streamer }: { streamer: StreamerCardData }) {
  return (
    <Card glow className="flex h-full flex-col">
      <div className="flex items-start gap-3">
        <Avatar src={streamer.image} name={streamer.name} size="lg" ring />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate font-display font-semibold text-white">
              {streamer.name || streamer.tipperId}
            </h3>
            <Badge variant={tierBadgeVariant(streamer.tier)}>{streamer.tier}</Badge>
            {streamer.customBadge ? (
              <Badge variant="neon">{streamer.customBadge}</Badge>
            ) : null}
          </div>
          <p className="text-sm text-neon">@{streamer.tipperId}</p>
          <p className="mt-2 line-clamp-2 text-sm text-zinc-400">
            {streamer.bio || "Egyptian streamer on Tipper."}
          </p>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-neon/10 pt-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-zinc-500">Tips</p>
          <p className="font-display font-semibold text-neon">
            {formatEgp(streamer.totalEarnings)}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href={`/${streamer.tipperId}`}>
            <NeonButton variant="ghost" size="sm">
              Profile
            </NeonButton>
          </Link>
          <Link href={`/${streamer.tipperId}?tip=1`}>
            <NeonButton size="sm">Tip</NeonButton>
          </Link>
        </div>
      </div>
    </Card>
  );
}

export function StreamerCardSkeleton() {
  return (
    <Card className="animate-pulse space-y-4">
      <div className="flex gap-3">
        <div className="h-16 w-16 rounded-full bg-zinc-800" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-1/2 rounded bg-zinc-800" />
          <div className="h-3 w-1/3 rounded bg-zinc-800" />
          <div className="h-3 w-full rounded bg-zinc-800" />
        </div>
      </div>
      <div className="h-10 rounded bg-zinc-800" />
    </Card>
  );
}
