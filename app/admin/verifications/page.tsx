import { AdminVerificationsClient } from "@/components/admin/admin-verifications-client";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · Verifications" };

export default async function AdminVerificationsPage() {
  const rows = await prisma.donorVerification.findMany({
    where: { status: "PENDING" },
    orderBy: { createdAt: "desc" },
    include: {
      donor: {
        select: { tipperId: true, name: true, email: true, image: true },
      },
    },
  });

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-white">
        Donor Verifications
      </h1>
      <p className="mt-1 text-sm text-zinc-500">
        Approve ID uploads for anti-whale / large tips
      </p>
      <div className="mt-6">
        <AdminVerificationsClient rows={JSON.parse(JSON.stringify(rows))} />
      </div>
    </div>
  );
}
