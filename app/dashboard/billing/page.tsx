import { SubscriptionTiers } from "@/components/billing/subscription-tiers";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { redirect } from "next/navigation";

export const metadata = {
  title: "Subscription & Billing",
};

export default async function BillingPage() {
  const session = await auth();

  if (!session?.user?.id || session.user.needsRegistration) {
    redirect("/auth/signin?callbackUrl=/dashboard/billing");
  }

  if (session.user.role !== "STREAMER") {
    redirect("/dashboard?error=streamer_only");
  }

  if (session.user.kycStatus !== "VERIFIED") {
    redirect("/dashboard?error=kyc_required&tab=kyc");
  }

  const profile = await prisma.streamerProfile.findUnique({
    where: { userId: session.user.id },
    select: { tier: true },
  });

  if (!profile) {
    redirect("/onboarding/streamer");
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard"
          className="text-sm text-zinc-400 transition hover:text-neon"
        >
          ← Back to Dashboard
        </Link>
        <Link
          href="/streamer"
          className="text-sm text-zinc-400 transition hover:text-neon"
        >
          Streamer Hub →
        </Link>
      </div>

      <SubscriptionTiers currentTier={profile.tier} />
    </div>
  );
}
