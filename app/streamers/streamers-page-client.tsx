"use client";

import { StreamersSearchClient } from "@/components/streamers/streamers-search-client";
import type { StreamerCardData } from "@/lib/streamers";
import { Suspense } from "react";

export function StreamersPageClient({
  initialQuery,
  initialStreamers,
}: {
  initialQuery: string;
  initialStreamers: StreamerCardData[];
}) {
  return (
    <Suspense
      fallback={
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-48 animate-pulse rounded-2xl bg-zinc-800/60"
            />
          ))}
        </div>
      }
    >
      <StreamersSearchClient
        initialQuery={initialQuery}
        initialStreamers={initialStreamers}
      />
    </Suspense>
  );
}
