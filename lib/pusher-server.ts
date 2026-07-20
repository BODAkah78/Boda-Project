import Pusher from "pusher";
import {
  DONATION_EVENT,
  streamerChannelName,
  type NewDonationEvent,
} from "@/lib/donation-events";

let pusherInstance: Pusher | null = null;

export function isPusherConfigured(): boolean {
  return Boolean(
    process.env.PUSHER_APP_ID &&
      process.env.PUSHER_KEY &&
      process.env.PUSHER_SECRET &&
      process.env.PUSHER_CLUSTER
  );
}

/** Server-side Pusher singleton (Node runtime only). */
export function getPusherServer(): Pusher | null {
  if (!isPusherConfigured()) {
    return null;
  }

  if (!pusherInstance) {
    pusherInstance = new Pusher({
      appId: process.env.PUSHER_APP_ID!,
      key: process.env.PUSHER_KEY!,
      secret: process.env.PUSHER_SECRET!,
      cluster: process.env.PUSHER_CLUSTER!,
      useTLS: true,
    });
  }

  return pusherInstance;
}

export async function triggerNewDonationEvent(
  streamerId: string,
  payload: NewDonationEvent
): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const pusher = getPusherServer();
  if (!pusher) {
    console.warn(
      "[pusher] Skipping new-donation event — Pusher env vars not configured"
    );
    return { ok: true, skipped: true };
  }

  try {
    await pusher.trigger(streamerChannelName(streamerId), DONATION_EVENT, payload);
    return { ok: true };
  } catch (error) {
    console.error("[pusher] Failed to trigger new-donation", error);
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Pusher trigger failed",
    };
  }
}
