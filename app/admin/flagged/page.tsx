import { AdminFlaggedClient } from "@/components/admin/admin-flagged-client";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · Flagged" };

export default async function AdminFlaggedPage() {
  const flagged = await prisma.donation.findMany({
    where: { status: "FLAGGED" },
    orderBy: { createdAt: "desc" },
    include: {
      donor: {
        select: {
          id: true,
          tipperId: true,
          name: true,
          email: true,
          isDonorVerified: true,
        },
      },
      streamer: {
        select: { tipperId: true, name: true },
      },
      flaggedTransaction: true,
    },
  });

  const pendingInstapay = await prisma.donation.findMany({
    where: { status: "PENDING", gateway: "INSTAPAY" },
    orderBy: { createdAt: "desc" },
    include: {
      donor: { select: { tipperId: true, name: true } },
      streamer: { select: { tipperId: true } },
    },
  });

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-white">
        Flagged Transactions
      </h1>
      <p className="mt-1 text-sm text-zinc-500">
        Anti-whale review · InstaPay confirmations
      </p>
      <div className="mt-6">
        <AdminFlaggedClient
          flagged={JSON.parse(JSON.stringify(flagged))}
          pendingInstapay={JSON.parse(JSON.stringify(pendingInstapay))}
        />
      </div>
    </div>
  );
}
