"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function becomeStreamerAction() {
  const session = await auth();
  if (!session?.user?.id || session.user.needsRegistration) {
    redirect("/auth/signin");
  }

  if (session.user.role !== "USER") {
    redirect("/dashboard");
  }

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: session.user.id },
      data: { role: "STREAMER" },
    });

    const profile = await tx.streamerProfile.upsert({
      where: { userId: session.user.id },
      update: {},
      create: {
        userId: session.user.id,
        tier: "FREE",
        totalEarnings: 0,
        optOutLeaderboard: false,
        obsOverlayEnabled: false,
      },
    });

    const active = await tx.streamerSubscription.findFirst({
      where: { streamerId: profile.id, isActive: true },
    });

    if (!active) {
      await tx.streamerSubscription.create({
        data: {
          streamerId: profile.id,
          tier: "FREE",
          isActive: true,
          startDate: new Date(),
        },
      });
    }
  });

  revalidatePath("/dashboard");
  revalidatePath("/streamers");
  redirect("/dashboard?tab=kyc");
}
