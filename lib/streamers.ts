import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

export type StreamerCardData = {
  id: string;
  tipperId: string;
  name: string | null;
  image: string | null;
  bio: string | null;
  kycStatus: string;
  isBanned: boolean;
  tier: "FREE" | "SILVER" | "GOLD";
  totalEarnings: number;
  customBadge: string | null;
  optOutLeaderboard: boolean;
};

export type PublicProfile = {
  id: string;
  tipperId: string;
  name: string | null;
  image: string | null;
  bio: string | null;
  role: string;
  kycStatus: string;
  isBanned: boolean;
  socialLinks: { id: string; platform: string; url: string }[];
  streamerProfile: {
    tier: "FREE" | "SILVER" | "GOLD";
    totalEarnings: number;
    customBadge: string | null;
    optOutLeaderboard: boolean;
    obsOverlayEnabled: boolean;
  } | null;
  completedTipsCount: number;
};

export async function searchStreamers(
  query: string,
  take = 24
): Promise<StreamerCardData[]> {
  const q = query.trim();

  const where: Prisma.UserWhereInput = {
    role: "STREAMER",
    isBanned: false,
    streamerProfile: { isNot: null },
    ...(q
      ? {
          OR: [
            { tipperId: { contains: q, mode: "insensitive" } },
            { name: { contains: q, mode: "insensitive" } },
            { bio: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const users = await prisma.user.findMany({
    where,
    take,
    orderBy: [
      { streamerProfile: { totalEarnings: "desc" } },
      { tipperId: "asc" },
    ],
    select: {
      id: true,
      tipperId: true,
      name: true,
      image: true,
      bio: true,
      kycStatus: true,
      isBanned: true,
      streamerProfile: {
        select: {
          tier: true,
          totalEarnings: true,
          customBadge: true,
          optOutLeaderboard: true,
        },
      },
    },
  });

  return users
    .filter((u) => u.streamerProfile)
    .map((u) => ({
      id: u.id,
      tipperId: u.tipperId,
      name: u.name,
      image: u.image,
      bio: u.bio,
      kycStatus: u.kycStatus,
      isBanned: u.isBanned,
      tier: u.streamerProfile!.tier,
      totalEarnings: u.streamerProfile!.totalEarnings,
      customBadge: u.streamerProfile!.customBadge,
      optOutLeaderboard: u.streamerProfile!.optOutLeaderboard,
    }));
}

export async function getFeaturedStreamers(
  take = 6
): Promise<StreamerCardData[]> {
  return searchStreamers("", take);
}

export async function getPublicProfile(
  tipperId: string
): Promise<PublicProfile | null> {
  const user = await prisma.user.findFirst({
    where: {
      tipperId: { equals: tipperId, mode: "insensitive" },
    },
    select: {
      id: true,
      tipperId: true,
      name: true,
      image: true,
      bio: true,
      role: true,
      kycStatus: true,
      isBanned: true,
      socialLinks: {
        select: { id: true, platform: true, url: true },
        orderBy: { platform: "asc" },
      },
      streamerProfile: {
        select: {
          tier: true,
          totalEarnings: true,
          customBadge: true,
          optOutLeaderboard: true,
          obsOverlayEnabled: true,
        },
      },
      _count: {
        select: {
          donationsReceived: {
            where: { status: "COMPLETED" },
          },
        },
      },
    },
  });

  if (!user) return null;

  return {
    id: user.id,
    tipperId: user.tipperId,
    name: user.name,
    image: user.image,
    bio: user.bio,
    role: user.role,
    kycStatus: user.kycStatus,
    isBanned: user.isBanned,
    socialLinks: user.socialLinks,
    streamerProfile: user.streamerProfile,
    completedTipsCount: user._count.donationsReceived,
  };
}
