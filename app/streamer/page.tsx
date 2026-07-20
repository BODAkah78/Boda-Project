import { Card } from "@/components/ui/card";
import { Badge, tierBadgeVariant } from "@/components/ui/badge";
import { NeonButton } from "@/components/ui/neon-button";
import { OverlaySettings } from "@/components/streamer/overlay-settings";
import { auth } from "@/auth";
import { ensureOverlayToken } from "@/lib/overlay-token";
import { prisma } from "@/lib/prisma";
import { formatEgp } from "@/lib/utils";
import Link from "next/link";
import { redirect } from "next/navigation";

export const metadata = {
  title: "Streamer Hub",
};

export default async function StreamerHubPage() {
  const session = await auth();

  if (
    !session?.user?.id ||
    session.user.role !== "STREAMER" ||
    session.user.kycStatus !== "VERIFIED"
  ) {
    redirect("/dashboard?error=kyc_required");
  }

  const profile = await prisma.streamerProfile.findUnique({
    where: { userId: session.user.id },
    select: {
      tier: true,
      totalEarnings: true,
      obsOverlayEnabled: true,
      obsOverlayToken: true,
      ttsEnabled: true,
      optOutLeaderboard: true,
      customBadge: true,
    },
  });

  let overlayToken = profile?.obsOverlayToken ?? null;
  if (profile?.obsOverlayEnabled && !overlayToken) {
    overlayToken = await ensureOverlayToken(session.user.id);
  }

  const recent = await prisma.donation.findMany({
    where: { streamerId: session.user.id },
    orderBy: { createdAt: "desc" },
    take: 10,
    select: {
      id: true,
      amount: true,
      message: true,
      status: true,
      isAnonymous: true,
      createdAt: true,
      donor: { select: { tipperId: true, name: true } },
    },
  });

  const baseUrl =
    process.env.NEXTAUTH_URL?.replace(/\/$/, "") ||
    process.env.AUTH_URL?.replace(/\/$/, "") ||
    "http://localhost:3000";

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">
            Streamer Hub
          </h1>
          <p className="mt-1 text-zinc-400">
            @{session.user.tipperId} · earnings, alerts & OBS
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard/billing">
            <NeonButton variant="outline" size="sm">
              Billing
            </NeonButton>
          </Link>
          <Link href="/dashboard?tab=payouts">
            <NeonButton variant="outline" size="sm">
              Payouts
            </NeonButton>
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-xs uppercase text-zinc-500">Earnings</p>
          <p className="mt-1 font-display text-2xl text-neon">
            {formatEgp(profile?.totalEarnings ?? 0)}
          </p>
        </Card>
        <Card>
          <p className="text-xs uppercase text-zinc-500">Tier</p>
          {profile ? (
            <Badge
              className="mt-2"
              variant={tierBadgeVariant(profile.tier)}
            >
              {profile.tier}
            </Badge>
          ) : null}
        </Card>
        <Card>
          <p className="text-xs uppercase text-zinc-500">OBS Overlay</p>
          <p className="mt-1 font-display text-xl text-white">
            {profile?.obsOverlayEnabled ? "Enabled" : "Disabled"}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {profile?.ttsEnabled ? "TTS on" : "TTS off"}
          </p>
        </Card>
      </div>

      <Card className="mt-8" glow>
        <h2 className="font-display text-lg font-semibold text-white">
          Live alerts & OBS overlay
        </h2>
        <p className="mt-1 text-sm text-zinc-400">
          Animated tip alerts with text-to-speech for your stream.
        </p>
        <div className="mt-5">
          <OverlaySettings
            streamerId={session.user.id}
            initialEnabled={profile?.obsOverlayEnabled ?? false}
            initialTtsEnabled={profile?.ttsEnabled ?? true}
            initialToken={overlayToken}
            baseUrl={baseUrl}
          />
        </div>
      </Card>

      <Card className="mt-8">
        <h2 className="font-display text-lg font-semibold text-white">
          Recent donations
        </h2>
        {recent.length === 0 ? (
          <p className="mt-4 text-sm text-zinc-500">No donations yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-neon/10">
            {recent.map((d) => (
              <li
                key={d.id}
                className="flex items-center justify-between py-3 text-sm"
              >
                <div>
                  <p className="text-white">
                    {d.isAnonymous
                      ? "Anonymous"
                      : `@${d.donor.tipperId}`}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {d.message || "No message"} · {d.status}
                  </p>
                </div>
                <span className="font-display text-neon">
                  {formatEgp(d.amount)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
