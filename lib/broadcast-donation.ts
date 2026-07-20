import type { NewDonationEvent } from "@/lib/donation-events";
import { triggerNewDonationEvent } from "@/lib/pusher-server";
import { prisma } from "@/lib/prisma";

/**
 * Load a completed donation and broadcast `new-donation` on the streamer's
 * private Pusher channel.
 */
export async function broadcastCompletedDonation(
  donationId: string,
  opts?: { isTest?: boolean }
): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const donation = await prisma.donation.findUnique({
    where: { id: donationId },
    include: {
      donor: {
        select: { name: true, tipperId: true, image: true },
      },
      streamer: {
        select: {
          id: true,
          streamerProfile: {
            select: { obsOverlayEnabled: true },
          },
        },
      },
    },
  });

  if (!donation) {
    return { ok: false, error: "Donation not found" };
  }

  if (donation.status !== "COMPLETED" && !opts?.isTest) {
    return { ok: false, error: "Donation is not completed" };
  }

  // Still broadcast test alerts even if overlay disabled; skip real ones if off
  if (
    !opts?.isTest &&
    donation.streamer.streamerProfile &&
    !donation.streamer.streamerProfile.obsOverlayEnabled
  ) {
    return { ok: true, skipped: true };
  }

  const donorName = donation.isAnonymous
    ? "Anonymous"
    : donation.donor.name?.trim() ||
      `@${donation.donor.tipperId}` ||
      "A tipper";

  const payload: NewDonationEvent = {
    donationId: donation.id,
    donorName,
    amount: donation.amount,
    message: donation.message,
    currency: "EGP",
    donorAvatar: donation.isAnonymous ? null : donation.donor.image,
    createdAt: (donation.processedAt ?? donation.createdAt).toISOString(),
    isAnonymous: donation.isAnonymous,
    isTest: opts?.isTest,
  };

  return triggerNewDonationEvent(donation.streamerId, payload);
}

/** Broadcast a synthetic test tip without creating a Donation row. */
export async function broadcastTestDonation(streamerId: string) {
  const payload: NewDonationEvent = {
    donationId: `test-${Date.now()}`,
    donorName: "Test Tipper",
    amount: 100,
    message: "This is a test alert from Tipper!",
    currency: "EGP",
    donorAvatar: null,
    createdAt: new Date().toISOString(),
    isAnonymous: false,
    isTest: true,
  };

  return triggerNewDonationEvent(streamerId, payload);
}
