import { AdminPaymentAccountsClient } from "@/components/admin/admin-payment-accounts-client";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · Payment Accounts" };

export default async function AdminPaymentAccountsPage() {
  const accounts = await prisma.platformPaymentMethod.findMany({
    orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
  });

  return (
    <div>
      <h1 className="font-display text-3xl font-bold text-white">
        Payment Accounts
      </h1>
      <p className="mt-1 text-sm text-zinc-400">
        Configure global Tipper receiving accounts (InstaPay, wallets, banks).
      </p>
      <div className="mt-8">
        <AdminPaymentAccountsClient
          initialAccounts={accounts.map((a) => ({
            ...a,
            createdAt: a.createdAt.toISOString(),
          }))}
        />
      </div>
    </div>
  );
}
