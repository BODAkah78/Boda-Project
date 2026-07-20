"use client";

import {
  DONATION_EVENT,
  streamerChannelName,
  type NewDonationEvent,
} from "@/lib/donation-events";
import { getPusherClient, getPusherClientKey } from "@/lib/pusher-client";
import { useEffect, useRef, useState } from "react";
import type { Channel } from "pusher-js";

export type PusherConnectionState =
  | "idle"
  | "connecting"
  | "connected"
  | "unavailable"
  | "failed"
  | "disconnected";

/**
 * Subscribe to a streamer's private donation channel.
 * Use `overlayToken` for OBS; omit for authenticated session.
 */
export function usePusherChannel(options: {
  streamerId: string | null | undefined;
  overlayToken?: string;
  enabled?: boolean;
  onDonation?: (event: NewDonationEvent) => void;
}) {
  const { streamerId, overlayToken, enabled = true, onDonation } = options;
  const [connectionState, setConnectionState] =
    useState<PusherConnectionState>("idle");
  const [configured] = useState(() => Boolean(getPusherClientKey()));
  const onDonationRef = useRef(onDonation);
  onDonationRef.current = onDonation;

  useEffect(() => {
    if (!enabled || !streamerId || !configured) {
      setConnectionState(configured ? "idle" : "unavailable");
      return;
    }

    const pusher = getPusherClient(
      overlayToken ? { overlayToken } : undefined
    );
    if (!pusher) {
      setConnectionState("unavailable");
      return;
    }

    setConnectionState("connecting");

    const onState = (states: { current: string }) => {
      const current = states.current as PusherConnectionState;
      setConnectionState(current);
    };
    pusher.connection.bind("state_change", onState);
    setConnectionState(pusher.connection.state as PusherConnectionState);

    const channelName = streamerChannelName(streamerId);
    const channel: Channel = pusher.subscribe(channelName);

    const handler = (data: NewDonationEvent) => {
      onDonationRef.current?.(data);
    };
    channel.bind(DONATION_EVENT, handler);

    return () => {
      channel.unbind(DONATION_EVENT, handler);
      pusher.unsubscribe(channelName);
      pusher.connection.unbind("state_change", onState);
    };
  }, [streamerId, overlayToken, enabled, configured]);

  return { connectionState, configured };
}
