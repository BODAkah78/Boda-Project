import { auth } from "@/auth";
import {
  ensureOverlayToken,
  rotateOverlayToken,
} from "@/lib/overlay-token";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const patchSchema = z.object({
  obsOverlayEnabled: z.boolean().optional(),
  ttsEnabled: z.boolean().optional(),
  rotateToken: z.boolean().optional(),
});

async function requireStreamer() {
  const session = await auth();
  if (
    !session?.user?.id ||
    session.user.role !== "STREAMER" ||
    session.user.kycStatus !== "VERIFIED" ||
    session.user.needsRegistration
  ) {
    return null;
  }
  return session;
}

export async function GET() {
  const session = await requireStreamer();
  if (!session) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const profile = await prisma.streamerProfile.findUnique({
    where: { userId: session.user.id },
    select: {
      obsOverlayEnabled: true,
      obsOverlayToken: true,
      ttsEnabled: true,
    },
  });

  if (!profile) {
    return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  }

  let token = profile.obsOverlayToken;
  if (profile.obsOverlayEnabled && !token) {
    token = await ensureOverlayToken(session.user.id);
  }

  return NextResponse.json({
    obsOverlayEnabled: profile.obsOverlayEnabled,
    ttsEnabled: profile.ttsEnabled,
    obsOverlayToken: token,
  });
}

export async function PATCH(request: NextRequest) {
  const session = await requireStreamer();
  if (!session) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }

  const { obsOverlayEnabled, ttsEnabled, rotateToken } = parsed.data;

  if (rotateToken) {
    const token = await rotateOverlayToken(session.user.id);
    const profile = await prisma.streamerProfile.findUnique({
      where: { userId: session.user.id },
      select: { obsOverlayEnabled: true, ttsEnabled: true },
    });
    return NextResponse.json({
      obsOverlayEnabled: profile?.obsOverlayEnabled ?? true,
      ttsEnabled: profile?.ttsEnabled ?? true,
      obsOverlayToken: token,
    });
  }

  if (obsOverlayEnabled === true) {
    await ensureOverlayToken(session.user.id);
  }

  const updated = await prisma.streamerProfile.update({
    where: { userId: session.user.id },
    data: {
      ...(obsOverlayEnabled !== undefined ? { obsOverlayEnabled } : {}),
      ...(ttsEnabled !== undefined ? { ttsEnabled } : {}),
    },
    select: {
      obsOverlayEnabled: true,
      obsOverlayToken: true,
      ttsEnabled: true,
    },
  });

  let token = updated.obsOverlayToken;
  if (updated.obsOverlayEnabled && !token) {
    token = await ensureOverlayToken(session.user.id);
  }

  return NextResponse.json({
    obsOverlayEnabled: updated.obsOverlayEnabled,
    ttsEnabled: updated.ttsEnabled,
    obsOverlayToken: token,
  });
}
