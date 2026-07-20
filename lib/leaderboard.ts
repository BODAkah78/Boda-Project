import { prisma } from "@/lib/prisma";
import type { LeaderboardRow } from "@/components/ui/leaderboard-table";

export async function getTopStreamers(limit = 50): Promise<LeaderboardRow[]> {
  const profiles = await prisma.streamerProfile.findMany({
    where: {
      optOutLeaderboard: false,
      user: {
        role: "STREAMER",
        isBanned: false,
      },
    },
    orderBy: { totalEarnings: "desc" },
    take: limit,
    select: {
      totalEarnings: true,
      customBadge: true,
      user: {
        select: {
          tipperId: true,
          name: true,
          image: true,
        },
      },
    },
  });

  return profiles.map((p, index) => ({
    rank: index + 1,
    tipperId: p.user.tipperId,
    name: p.user.name,
    image: p.user.image,
    amount: p.totalEarnings,
    customBadge: p.customBadge,
  }));
}

export async function getTopDonors(limit = 50): Promise<LeaderboardRow[]> {
  const aggregates = await prisma.donation.groupBy({
    by: ["donorId"],
    where: {
      status: "COMPLETED",
      donor: {
        isBanned: false,
      },
    },
    _sum: { amount: true },
    orderBy: { _sum: { amount: "desc" } },
    take: limit,
  });

  if (aggregates.length === 0) return [];

  const donors = await prisma.user.findMany({
    where: { id: { in: aggregates.map((a) => a.donorId) } },
    select: {
      id: true,
      tipperId: true,
      name: true,
      image: true,
      streamerProfile: {
        select: { customBadge: true },
      },
    },
  });

  const byId = new Map(donors.map((d) => [d.id, d]));

  const rows: LeaderboardRow[] = [];

  for (let index = 0; index < aggregates.length; index++) {
    const row = aggregates[index];
    if (!row) continue;
    const donor = byId.get(row.donorId);
    if (!donor) continue;
    rows.push({
      rank: index + 1,
      tipperId: donor.tipperId,
      name: donor.name,
      image: donor.image,
      amount: row._sum?.amount ?? 0,
      // Donor-specific badges land in Step 3; reuse streamer badge if present
      customBadge: donor.streamerProfile?.customBadge ?? null,
    });
  }

  return rows;
}
