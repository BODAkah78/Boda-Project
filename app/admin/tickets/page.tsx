import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · Support" };

export default async function AdminTicketsPage() {
  const tickets = await prisma.supportTicket.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      user: { select: { tipperId: true, email: true } },
    },
  });

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-white">
        Support Tickets
      </h1>
      <p className="mt-1 text-sm text-zinc-500">
        Respond via email for now — full reply UI in a later pass
      </p>
      {tickets.length === 0 ? (
        <p className="mt-6 text-sm text-zinc-500">No tickets yet.</p>
      ) : (
        <ul className="mt-6 divide-y divide-red-500/10 rounded-xl border border-red-500/20">
          {tickets.map((t) => (
            <li key={t.id} className="px-4 py-4">
              <div className="flex items-center justify-between gap-2">
                <p className="font-medium text-white">{t.subject}</p>
                <Badge variant={t.status === "OPEN" ? "warning" : "default"}>
                  {t.status}
                </Badge>
              </div>
              <p className="mt-1 text-sm text-zinc-400">{t.message}</p>
              <p className="mt-2 text-xs text-zinc-600">
                @{t.user.tipperId} · {t.user.email}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
