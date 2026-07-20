import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { prisma } from "@/lib/prisma";
import { formatEgp } from "@/lib/utils";
import Link from "next/link";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · Donors" };

export default async function AdminDonorsPage() {
  const donors = await prisma.user.findMany({
    where: { role: { in: ["USER", "STREAMER"] } },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      tipperId: true,
      name: true,
      email: true,
      image: true,
      isDonorVerified: true,
      isBanned: true,
      role: true,
      donationsSent: {
        where: { status: "COMPLETED" },
        select: { amount: true },
      },
    },
  });

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-white">Donors</h1>
      <p className="mt-1 text-sm text-zinc-500">Recent accounts & tip totals</p>
      <ul className="mt-6 divide-y divide-red-500/10 rounded-xl border border-red-500/20">
        {donors.map((d) => {
          const total = d.donationsSent.reduce((s, x) => s + x.amount, 0);
          return (
            <li
              key={d.id}
              className="flex items-center justify-between gap-3 px-4 py-3"
            >
              <div className="flex items-center gap-3">
                <Avatar src={d.image} name={d.name} size="sm" />
                <div>
                  <Link
                    href={`/${d.tipperId}`}
                    className="text-white hover:text-red-300"
                  >
                    @{d.tipperId}
                  </Link>
                  <p className="text-xs text-zinc-500">{d.email}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-emerald-400">{formatEgp(total)}</p>
                <div className="mt-1 flex justify-end gap-1">
                  {d.isDonorVerified ? (
                    <Badge variant="success">Verified</Badge>
                  ) : null}
                  {d.isBanned ? <Badge variant="danger">Banned</Badge> : null}
                  <Badge variant="default">{d.role}</Badge>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
