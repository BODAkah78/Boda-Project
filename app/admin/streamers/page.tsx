import { AdminStreamersClient } from "@/components/admin/admin-streamers-client";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · Streamers" };

export default async function AdminStreamersPage({
  searchParams,
}: {
  searchParams: { q?: string; tier?: string; kyc?: string; banned?: string };
}) {
  const q = searchParams.q?.trim() ?? "";

  const streamers = await prisma.user.findMany({
    where: {
      role: "STREAMER",
      ...(q
        ? {
            OR: [
              { tipperId: { contains: q, mode: "insensitive" } },
              { name: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
      ...(searchParams.tier
        ? { streamerProfile: { tier: searchParams.tier as "FREE" | "SILVER" | "GOLD" } }
        : {}),
      ...(searchParams.kyc
        ? { kycStatus: searchParams.kyc as "NOT_SUBMITTED" | "PENDING" | "VERIFIED" | "REJECTED" }
        : {}),
      ...(searchParams.banned === "1"
        ? { isBanned: true }
        : searchParams.banned === "0"
          ? { isBanned: false }
          : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      tipperId: true,
      name: true,
      email: true,
      image: true,
      kycStatus: true,
      isBanned: true,
      banReason: true,
      streamerProfile: {
        select: {
          tier: true,
          totalEarnings: true,
          id: true,
        },
      },
      nationalIdDocuments: {
        orderBy: { createdAt: "desc" },
        take: 3,
        select: { id: true, imageUrl: true, status: true, createdAt: true },
      },
    },
  });

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-white">Streamers</h1>
      <p className="mt-1 text-sm text-zinc-500">
        Ban, set tier, review KYC documents
      </p>
      <div className="mt-6">
        <AdminStreamersClient
          initial={streamers}
          filters={{
            q,
            tier: searchParams.tier ?? "",
            kyc: searchParams.kyc ?? "",
            banned: searchParams.banned ?? "",
          }}
        />
      </div>
    </div>
  );
}
