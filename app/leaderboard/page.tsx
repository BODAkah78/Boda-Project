import { LeaderboardClient } from "@/components/leaderboard/leaderboard-client";
import { getTopDonors, getTopStreamers } from "@/lib/leaderboard";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Leaderboard",
};

export default async function LeaderboardPage() {
  const [streamers, donors] = await Promise.all([
    getTopStreamers(50),
    getTopDonors(50),
  ]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-8 text-center">
        <h1 className="font-display text-3xl font-bold text-neon text-neon-glow sm:text-4xl">
          Leaderboard
        </h1>
        <p className="mt-2 text-zinc-400">
          Top Egyptian streamers and donors on Tipper
        </p>
      </div>
      <LeaderboardClient
        initialStreamers={streamers}
        initialDonors={donors}
      />
    </div>
  );
}
