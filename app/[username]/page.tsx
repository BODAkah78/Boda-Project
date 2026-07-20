import { ProfileTipButton } from "@/components/profile/profile-tip-button";
import { Avatar } from "@/components/ui/avatar";
import { Badge, tierBadgeVariant } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { auth } from "@/auth";
import { getPublicProfile } from "@/lib/streamers";
import { RESERVED_PATHS, formatEgp } from "@/lib/utils";
import { Globe } from "lucide-react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

export const revalidate = 30;

export async function generateMetadata({
  params,
}: {
  params: { username: string };
}): Promise<Metadata> {
  const tipperId = params.username.toLowerCase();
  if (RESERVED_PATHS.has(tipperId)) return { title: "Not Found" };
  const user = await getPublicProfile(tipperId);
  if (!user) return { title: "Not Found" };
  return {
    title: `${user.name || user.tipperId} (@${user.tipperId})`,
    description: user.bio || `Tip @${user.tipperId} on Tipper`,
  };
}

export default async function PublicProfilePage({
  params,
  searchParams,
}: {
  params: { username: string };
  searchParams: { tip?: string };
}) {
  const tipperId = params.username.toLowerCase();
  if (RESERVED_PATHS.has(tipperId)) notFound();

  const [user, session] = await Promise.all([
    getPublicProfile(tipperId),
    auth(),
  ]);

  if (!user) notFound();

  const isStreamer = user.role === "STREAMER" && Boolean(user.streamerProfile);
  const tipReady =
    isStreamer &&
    !user.isBanned &&
    user.kycStatus === "VERIFIED";

  const tipDisabledReason = !isStreamer
    ? "This user is not a streamer."
    : user.isBanned
      ? "This account is banned and cannot receive tips."
      : user.kycStatus !== "VERIFIED"
        ? "Tips unlock after KYC verification."
        : null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <Card glow className="overflow-hidden">
        <div className="h-24 bg-neon-gradient opacity-40" />
        <div className="-mt-12 px-6 pb-8">
          <Avatar
            src={user.image}
            name={user.name}
            size="xl"
            ring
            className="border-4 border-card-bg"
          />

          <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="font-display text-3xl font-bold text-white">
                {user.name || user.tipperId}
              </h1>
              <p className="text-neon">@{user.tipperId}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {isStreamer ? <Badge variant="neon">Streamer</Badge> : null}
                {user.streamerProfile ? (
                  <Badge variant={tierBadgeVariant(user.streamerProfile.tier)}>
                    {user.streamerProfile.tier}
                  </Badge>
                ) : null}
                {user.streamerProfile?.customBadge ? (
                  <Badge variant="neon">
                    {user.streamerProfile.customBadge}
                  </Badge>
                ) : null}
                {user.streamerProfile?.optOutLeaderboard ? (
                  <Badge variant="default">Hidden from leaderboard</Badge>
                ) : null}
              </div>
            </div>

            {isStreamer ? (
              <ProfileTipButton
                streamerTipperId={user.tipperId}
                streamerId={user.id}
                streamerTier={user.streamerProfile?.tier ?? "FREE"}
                tipReady={tipReady}
                disabledReason={tipDisabledReason}
                isLoggedIn={Boolean(
                  session?.user?.id && !session.user.needsRegistration
                )}
                autoOpen={searchParams.tip === "1"}
              />
            ) : null}
          </div>

          {user.bio ? (
            <p className="mt-6 text-zinc-300">{user.bio}</p>
          ) : (
            <p className="mt-6 text-zinc-500">No bio yet.</p>
          )}

          {isStreamer && user.streamerProfile ? (
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-neon/15 bg-black/30 p-4">
                <p className="text-xs uppercase tracking-wider text-zinc-500">
                  Total tips
                </p>
                <p className="mt-1 font-display text-xl font-bold text-neon">
                  {formatEgp(user.streamerProfile.totalEarnings)}
                </p>
              </div>
              <div className="rounded-xl border border-neon/15 bg-black/30 p-4">
                <p className="text-xs uppercase tracking-wider text-zinc-500">
                  Completed tips
                </p>
                <p className="mt-1 font-display text-xl font-bold text-white">
                  {user.completedTipsCount}
                </p>
              </div>
              <div className="rounded-xl border border-neon/15 bg-black/30 p-4">
                <p className="text-xs uppercase tracking-wider text-zinc-500">
                  Tier
                </p>
                <p className="mt-1 font-display text-xl font-bold text-white">
                  {user.streamerProfile.tier}
                </p>
              </div>
            </div>
          ) : null}

          {user.socialLinks.length > 0 ? (
            <div className="mt-8 flex flex-wrap gap-3">
              {user.socialLinks.map((link) => (
                <a
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-neon/25 px-3 py-2 text-sm text-zinc-300 transition hover:border-neon hover:text-neon"
                >
                  <Globe className="h-4 w-4" />
                  {link.platform}
                </a>
              ))}
            </div>
          ) : null}
        </div>
      </Card>
    </div>
  );
}
