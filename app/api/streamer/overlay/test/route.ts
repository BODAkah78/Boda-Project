import { auth } from "@/auth";
import { broadcastTestDonation } from "@/lib/broadcast-donation";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST() {
  const session = await auth();
  if (
    !session?.user?.id ||
    session.user.role !== "STREAMER" ||
    session.user.kycStatus !== "VERIFIED"
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const profile = await prisma.streamerProfile.findUnique({
    where: { userId: session.user.id },
    select: { obsOverlayEnabled: true },
  });

  if (!profile?.obsOverlayEnabled) {
    return NextResponse.json(
      { error: "Enable the OBS overlay first" },
      { status: 400 }
    );
  }

  const result = await broadcastTestDonation(session.user.id);
  return NextResponse.json({
    success: result.ok,
    skipped: result.skipped ?? false,
    error: result.error,
  });
}
