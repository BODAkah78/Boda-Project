import { NeonButton } from "@/components/ui/neon-button";
import { Card } from "@/components/ui/card";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { becomeStreamerAction } from "@/app/onboarding/streamer/actions";

export const metadata = {
  title: "Become a Streamer",
};

export default async function BecomeStreamerPage() {
  const session = await auth();
  if (!session?.user?.id || session.user.needsRegistration) {
    redirect("/auth/signin?callbackUrl=/onboarding/streamer");
  }

  if (session.user.role === "STREAMER") {
    redirect("/dashboard?tab=payouts");
  }

  if (session.user.role === "SUPER_ADMIN") {
    redirect("/admin");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { tipperId: true, kycStatus: true },
  });

  return (
    <div className="mx-auto max-w-lg px-4 py-16 sm:px-6">
      <Card glow className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            Become a Streamer
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            Activate a FREE tier streamer profile for @{user?.tipperId}. You will
            start at 4% platform commission. Complete KYC to accept tips.
          </p>
        </div>
        <ul className="list-inside list-disc space-y-1 text-sm text-zinc-400">
          <li>FREE: 0 EGP/mo · 4% commission</li>
          <li>SILVER: 250 EGP/mo · 3% commission</li>
          <li>GOLD: 350 EGP/mo · 2% commission</li>
        </ul>
        <form action={becomeStreamerAction}>
          <NeonButton type="submit" className="w-full">
            Create Streamer Profile
          </NeonButton>
        </form>
      </Card>
    </div>
  );
}
