import { OverlayRuntime } from "@/components/overlay/overlay-runtime";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "OBS Overlay",
  robots: { index: false, follow: false },
};

export default async function OverlayPage({
  params,
}: {
  params: { token: string };
}) {
  const token = params.token?.trim();
  if (!token || token.length < 16) {
    notFound();
  }

  const profile = await prisma.streamerProfile.findFirst({
    where: { obsOverlayToken: token, obsOverlayEnabled: true },
    select: {
      userId: true,
      ttsEnabled: true,
      user: { select: { isBanned: true, role: true } },
    },
  });

  if (
    !profile ||
    profile.user.isBanned ||
    profile.user.role !== "STREAMER"
  ) {
    notFound();
  }

  return (
    <OverlayRuntime
      streamerId={profile.userId}
      overlayToken={token}
      ttsEnabled={profile.ttsEnabled}
    />
  );
}
