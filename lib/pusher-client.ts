"use client";

import PusherClient from "pusher-js";

let sessionClient: PusherClient | null = null;
let overlayClient: PusherClient | null = null;
let overlayClientToken: string | null = null;

export function getPusherClientKey(): {
  key: string;
  cluster: string;
} | null {
  const key = process.env.NEXT_PUBLIC_PUSHER_KEY;
  const cluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER;
  if (!key || !cluster) return null;
  return { key, cluster };
}

function buildClient(overlayToken?: string): PusherClient | null {
  const cfg = getPusherClientKey();
  if (!cfg) return null;

  return new PusherClient(cfg.key, {
    cluster: cfg.cluster,
    authEndpoint: "/api/pusher/auth",
    auth: {
      headers: overlayToken ? { "X-Overlay-Token": overlayToken } : {},
    },
  });
}

/**
 * Browser Pusher client.
 * - Session cookie auth for logged-in streamers
 * - Overlay token header for OBS browser-source (no session)
 */
export function getPusherClient(options?: {
  overlayToken?: string;
}): PusherClient | null {
  const token = options?.overlayToken;

  if (token) {
    if (overlayClient && overlayClientToken === token) {
      return overlayClient;
    }
    if (overlayClient) {
      overlayClient.disconnect();
    }
    overlayClient = buildClient(token);
    overlayClientToken = token;
    return overlayClient;
  }

  if (!sessionClient) {
    sessionClient = buildClient();
  }
  return sessionClient;
}

export function resetPusherClient() {
  if (sessionClient) {
    sessionClient.disconnect();
    sessionClient = null;
  }
  if (overlayClient) {
    overlayClient.disconnect();
    overlayClient = null;
    overlayClientToken = null;
  }
}
