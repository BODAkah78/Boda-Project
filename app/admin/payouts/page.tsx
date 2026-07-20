import { AdminPayoutsClient } from "@/components/admin/admin-payouts-client";
import { isWorkingPayoutDay } from "@/lib/payout-service";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · Payouts" };

export default async function AdminPayoutsPage() {
  const workingDay = await isWorkingPayoutDay();
  const pending = await prisma.payoutRequest.findMany({
    where: { status: "PENDING" },
    orderBy: { scheduledDate: "asc" },
    include: {
      streamer: {
        select: {
          totalEarnings: true,
          tier: true,
          user: { select: { tipperId: true, name: true, email: true } },
        },
      },
    },
  });

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-white">
        Manual Payouts
      </h1>
      <p className="mt-1 text-sm text-zinc-500">
        Today is {workingDay ? "a working payout day" : "NOT a payout day (Friday / inactive)"}
      </p>
      <div className="mt-6">
        <AdminPayoutsClient
          rows={JSON.parse(JSON.stringify(pending))}
          workingDay={workingDay}
        />
      </div>
    </div>
  );
}
