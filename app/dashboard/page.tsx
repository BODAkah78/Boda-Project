import { DashboardClient } from "@/components/dashboard/dashboard-client";
import { DashboardWelcome } from "@/components/welcome/welcome-heading";
import { auth } from "@/auth";
import { safeDecryptPaymentMethods } from "@/lib/payment-methods";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export const metadata = {
  title: "Dashboard",
};

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: { error?: string; tab?: string };
}) {
  const session = await auth();
  if (!session?.user?.id || session.user.needsRegistration) {
    redirect("/auth/signin");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      email: true,
      name: true,
      image: true,
      tipperId: true,
      bio: true,
      role: true,
      kycStatus: true,
      isDonorVerified: true,
      paymentMethods: true,
      socialLinks: {
        select: { platform: true, url: true },
      },
      streamerProfile: {
        select: {
          tier: true,
          totalEarnings: true,
          optOutLeaderboard: true,
          obsOverlayEnabled: true,
          payoutMethod: true,
        },
      },
      bonusPoints: {
        select: { points: true, reason: true, createdAt: true },
        orderBy: { createdAt: "desc" },
        take: 30,
      },
    },
  });

  if (!user) redirect("/auth/signin");

  const bonusTotal = user.bonusPoints.reduce((sum, b) => sum + b.points, 0);

  const tippingMethods = safeDecryptPaymentMethods(user.paymentMethods);
  const payoutMethods = safeDecryptPaymentMethods(
    user.streamerProfile?.payoutMethod
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <DashboardWelcome name={user.name ?? user.tipperId} />

      {searchParams.error === "kyc_required" ? (
        <div className="mt-4 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          Streamer hub requires verified KYC. Upload documents in the KYC tab.
        </div>
      ) : null}

      <div className="mt-8">
        <DashboardClient
          user={{
            id: user.id,
            email: user.email,
            name: user.name,
            image: user.image,
            tipperId: user.tipperId,
            bio: user.bio,
            role: user.role,
            kycStatus: user.kycStatus,
            isDonorVerified: user.isDonorVerified,
            bonusTotal,
            socialLinks: user.socialLinks,
            streamerProfile: user.streamerProfile
              ? {
                  tier: user.streamerProfile.tier,
                  totalEarnings: user.streamerProfile.totalEarnings,
                  optOutLeaderboard: user.streamerProfile.optOutLeaderboard,
                  obsOverlayEnabled: user.streamerProfile.obsOverlayEnabled,
                }
              : null,
            bonusPoints: user.bonusPoints,
            tippingMethods,
            payoutMethods,
          }}
          initialTab={searchParams.tab}
        />
      </div>
    </div>
  );
}
