"use client";

import {
  LeaderboardTable,
  type LeaderboardRow,
} from "@/components/ui/leaderboard-table";
import { NeonButton } from "@/components/ui/neon-button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

export function LeaderboardClient({
  initialStreamers,
  initialDonors,
}: {
  initialStreamers: LeaderboardRow[];
  initialDonors: LeaderboardRow[];
}) {
  const [streamers, setStreamers] = useState(initialStreamers);
  const [donors, setDonors] = useState(initialDonors);
  const [loading, setLoading] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, dRes] = await Promise.all([
        fetch("/api/leaderboard/streamers"),
        fetch("/api/leaderboard/donors"),
      ]);
      if (sRes.ok) {
        const data = (await sRes.json()) as {
          rows: LeaderboardRow[];
          updatedAt: string;
        };
        setStreamers(data.rows);
        setUpdatedAt(data.updatedAt);
      }
      if (dRes.ok) {
        const data = (await dRes.json()) as { rows: LeaderboardRow[] };
        setDonors(data.rows);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      void refresh();
    }, 30_000);
    return () => clearInterval(id);
  }, [refresh]);

  return (
    <div>
      <div className="mb-4 flex items-center justify-end gap-3">
        {updatedAt ? (
          <span className="text-xs text-zinc-500">
            Updated {new Date(updatedAt).toLocaleTimeString()}
          </span>
        ) : null}
        <NeonButton
          variant="outline"
          size="sm"
          onClick={() => void refresh()}
          isLoading={loading}
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </NeonButton>
      </div>

      <Tabs defaultValue="streamers">
        <TabsList className="w-full sm:w-auto">
          <TabsTrigger value="streamers">Top Streamers</TabsTrigger>
          <TabsTrigger value="donors">Top Donors</TabsTrigger>
        </TabsList>
        <TabsContent value="streamers">
          <LeaderboardTable
            rows={streamers}
            amountLabel="Earnings"
            emptyMessage="No streamers on the board yet."
          />
        </TabsContent>
        <TabsContent value="donors">
          <LeaderboardTable
            rows={donors}
            amountLabel="Donated"
            emptyMessage="No completed donations yet."
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
