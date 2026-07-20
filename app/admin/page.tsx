import { Card } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { formatEgpPrecise } from "@/lib/utils";

export const revalidate = 10;

export const metadata = { title: "Admin Dashboard" };

export default async function AdminDashboardPage() {
  const [
    donationAgg,
    commissionAgg,
    gatewayAgg,
    pendingPayouts,
    flaggedCount,
    pendingVerifications,
  ] = await Promise.all([
    prisma.donation.aggregate({
      where: { status: "COMPLETED" },
      _sum: { amount: true },
      _count: true,
    }),
    prisma.donation.aggregate({
      where: { status: "COMPLETED" },
      _sum: { platformCommission: true },
    }),
    prisma.donation.aggregate({
      where: { status: "COMPLETED" },
      _sum: { gatewayFee: true },
    }),
    prisma.payoutRequest.aggregate({
      where: { status: "PENDING" },
      _sum: { amount: true },
      _count: true,
    }),
    prisma.donation.count({ where: { status: "FLAGGED" } }),
    prisma.donorVerification.count({ where: { status: "PENDING" } }),
  ]);

  const totalDonations = donationAgg._sum.amount ?? 0;
  const totalCommission = commissionAgg._sum.platformCommission ?? 0;
  const totalGateway = gatewayAgg._sum.gatewayFee ?? 0;
  const netProfit = totalCommission; // commissions are platform revenue

  const stats = [
    {
      label: "Total Donations",
      value: formatEgpPrecise(totalDonations),
      sub: `${donationAgg._count} completed tips`,
    },
    {
      label: "Platform Commissions",
      value: formatEgpPrecise(totalCommission),
      sub: "Gross fee revenue",
    },
    {
      label: "Net Profit",
      value: formatEgpPrecise(netProfit),
      sub: `Gateway fees tracked: ${formatEgpPrecise(totalGateway)}`,
    },
    {
      label: "Pending Payouts",
      value: formatEgpPrecise(pendingPayouts._sum.amount ?? 0),
      sub: `${pendingPayouts._count} requests`,
    },
    {
      label: "Flagged Donations",
      value: String(flaggedCount),
      sub: "Anti-whale review queue",
    },
    {
      label: "Pending Verifications",
      value: String(pendingVerifications),
      sub: "Donor KYC queue",
    },
  ];

  return (
    <div>
      <h1 className="font-display text-3xl font-bold text-white">
        Admin Dashboard
      </h1>
      <p className="mt-1 text-sm text-zinc-500">
        Live summary · revalidates every 10s
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((stat) => (
          <Card
            key={stat.label}
            className="border-red-500/20 bg-black/50"
          >
            <p className="text-xs uppercase tracking-wider text-zinc-500">
              {stat.label}
            </p>
            <p className="mt-2 font-display text-2xl font-bold text-emerald-400 drop-shadow-[0_0_12px_rgba(52,211,153,0.55)]">
              {stat.value}
            </p>
            <p className="mt-1 text-xs text-zinc-500">{stat.sub}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
