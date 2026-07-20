import { prisma } from "@/lib/prisma";
import type { StreamerTier } from "@prisma/client";

/**
 * Activate a streamer tier: deactivate prior subscription, create new one,
 * update StreamerProfile.tier.
 */
export async function setStreamerTier(
  streamerProfileId: string,
  tier: StreamerTier
): Promise<StreamerTier> {
  await prisma.$transaction(async (tx) => {
    await tx.streamerSubscription.updateMany({
      where: { streamerId: streamerProfileId, isActive: true },
      data: { isActive: false, endDate: new Date() },
    });

    await tx.streamerSubscription.create({
      data: {
        streamerId: streamerProfileId,
        tier,
        isActive: true,
        startDate: new Date(),
      },
    });

    await tx.streamerProfile.update({
      where: { id: streamerProfileId },
      data: { tier },
    });
  });

  return tier;
}
