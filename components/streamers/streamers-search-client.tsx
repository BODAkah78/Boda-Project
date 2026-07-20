"use client";

import {
  StreamerCard,
  StreamerCardSkeleton,
} from "@/components/streamers/streamer-card";
import { SearchBar } from "@/components/ui/search-bar";
import type { StreamerCardData } from "@/lib/streamers";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

export function StreamersSearchClient({
  initialQuery,
  initialStreamers,
}: {
  initialQuery: string;
  initialStreamers: StreamerCardData[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(initialQuery);
  const [streamers, setStreamers] = useState(initialStreamers);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const firstRender = useRef(true);

  const fetchStreamers = useCallback(async (q: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/streamers?q=${encodeURIComponent(q)}&take=24`
      );
      if (!res.ok) throw new Error("Search failed");
      const data = (await res.json()) as { streamers: StreamerCardData[] };
      setStreamers(data.streamers);
    } catch {
      setError("Could not load streamers. Try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const urlQ = searchParams.get("q") ?? "";
    if (urlQ !== query) {
      setQuery(urlQ);
      void fetchStreamers(urlQ);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  function handleSearch(value: string) {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);

    debounceRef.current = setTimeout(() => {
      const params = new URLSearchParams();
      if (value.trim()) params.set("q", value.trim());
      const qs = params.toString();
      router.replace(qs ? `/streamers?${qs}` : "/streamers", { scroll: false });

      if (firstRender.current && value === initialQuery) {
        firstRender.current = false;
        return;
      }
      void fetchStreamers(value.trim());
    }, 300);
  }

  return (
    <div>
      <SearchBar
        defaultValue={query}
        onSearch={handleSearch}
        navigateOnSubmit={false}
        className="mb-8 max-w-xl"
        expandOnFocus={false}
      />

      {error ? (
        <p className="mb-4 text-sm text-red-300">{error}</p>
      ) : null}

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <StreamerCardSkeleton key={i} />
          ))}
        </div>
      ) : streamers.length === 0 ? (
        <div className="rounded-2xl border border-neon/20 bg-card-bg/60 px-6 py-16 text-center">
          <p className="font-display text-lg text-white">No results</p>
          <p className="mt-2 text-sm text-zinc-400">
            {query
              ? `No streamers match “${query}”. Try another Tipper ID or name.`
              : "No streamers are available yet."}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {streamers.map((streamer) => (
            <StreamerCard key={streamer.id} streamer={streamer} />
          ))}
        </div>
      )}
    </div>
  );
}
