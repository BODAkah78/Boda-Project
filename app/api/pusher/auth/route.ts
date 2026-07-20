import { auth } from "@/auth";
import { streamerChannelName } from "@/lib/donation-events";
import { getPusherServer, isPusherConfigured } from "@/lib/pusher-server";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

/**
 * Authorizes private channel subscriptions for:
 * 1. Logged-in streamer (session) on their own channel
 * 2. OBS overlay via X-Overlay-Token header
 */
export async function POST(request: NextRequest) {
  if (!isPusherConfigured()) {
    return NextResponse.json(
      { error: "Pusher is not configured" },
      { status: 503 }
    );
  }

  const pusher = getPusherServer();
  if (!pusher) {
    return NextResponse.json(
      { error: "Pusher is not configured" },
      { status: 503 }
    );
  }

  const contentType = request.headers.get("content-type") ?? "";
  let socketId: string | null = null;
  let channelName: string | null = null;

  if (contentType.includes("application/json")) {
    const body = (await request.json().catch(() => null)) as {
      socket_id?: string;
      channel_name?: string;
    } | null;
    socketId = body?.socket_id ?? null;
    channelName = body?.channel_name ?? null;
  } else {
    const form = await request.formData().catch(() => null);
    if (form) {
      socketId = form.get("socket_id")?.toString() ?? null;
      channelName = form.get("channel_name")?.toString() ?? null;
    } else {
      const text = await request.text().catch(() => "");
      const params = new URLSearchParams(text);
      socketId = params.get("socket_id");
      channelName = params.get("channel_name");
    }
  }

  if (!socketId || !channelName) {
    return NextResponse.json(
      { error: "socket_id and channel_name are required" },
      { status: 400 }
    );
  }

  if (!channelName.startsWith("private-streamer-")) {
    return NextResponse.json({ error: "Invalid channel" }, { status: 403 });
  }

  const streamerId = channelName.slice("private-streamer-".length);
  if (!streamerId || channelName !== streamerChannelName(streamerId)) {
    return NextResponse.json({ error: "Invalid channel" }, { status: 403 });
  }

  const overlayToken = request.headers.get("X-Overlay-Token")?.trim();

  if (overlayToken) {
    const profile = await prisma.streamerProfile.findFirst({
      where: {
        userId: streamerId,
        obsOverlayToken: overlayToken,
        obsOverlayEnabled: true,
      },
      select: { id: true },
    });

    if (!profile) {
      return NextResponse.json(
        { error: "Invalid overlay token" },
        { status: 403 }
      );
    }

    return NextResponse.json(
      pusher.authorizeChannel(socketId, channelName)
    );
  }

  const session = await auth();
  const userId = session?.user?.id;

  if (!userId || session.user.needsRegistration) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const isOwner = userId === streamerId;
  const isAdmin = session.user.role === "SUPER_ADMIN";

  if (!isOwner && !isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json(pusher.authorizeChannel(socketId, channelName));
}
