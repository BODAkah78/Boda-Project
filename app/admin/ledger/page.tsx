import { AdminLedgerClient } from "@/components/admin/admin-ledger-client";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · Ledger" };

export default async function AdminLedgerPage({
  searchParams,
}: {
  searchParams: { type?: string };
}) {
  const type = searchParams.type;

  const transactions = await prisma.transaction.findMany({
    where: type
      ? {
          type: type as
            | "DONATION"
            | "PLATFORM_COMMISSION"
            | "GATEWAY_FEE"
            | "PAYOUT"
            | "REFUND",
        }
      : undefined,
    orderBy: { createdAt: "desc" },
    take: 200,
    select: {
      id: true,
      type: true,
      amount: true,
      description: true,
      balanceBefore: true,
      balanceAfter: true,
      createdAt: true,
      userId: true,
      streamerId: true,
      donationId: true,
    },
  });

  const platformCommission = await prisma.transaction.aggregate({
    where: { type: "PLATFORM_COMMISSION" },
    _sum: { amount: true },
  });

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-white">
        Financial Ledger
      </h1>
      <p className="mt-1 text-sm text-zinc-500">
        Platform commission wallet:{" "}
        <span className="text-emerald-400">
          {(platformCommission._sum.amount ?? 0).toFixed(2)} EGP
        </span>
      </p>
      <div className="mt-6">
        <AdminLedgerClient
          rows={JSON.parse(JSON.stringify(transactions))}
          typeFilter={type ?? ""}
        />
      </div>
    </div>
  );
}
