import { randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";

export function generateOverlayToken(): string {
  return randomBytes(24).toString("hex");
}

/** Ensure streamer has an overlay token; create one if missing. */
export async function ensureOverlayToken(userId: string): Promise<string> {
  const profile = await prisma.streamerProfile.findUnique({
    where: { userId },
    select: { id: true, obsOverlayToken: true },
  });

  if (!profile) {
    throw new Error("Streamer profile not found");
  }

  if (profile.obsOverlayToken) {
    return profile.obsOverlayToken;
  }

  const token = generateOverlayToken();
  await prisma.streamerProfile.update({
    where: { id: profile.id },
    data: { obsOverlayToken: token },
  });
  return token;
}

export async function rotateOverlayToken(userId: string): Promise<string> {
  const profile = await prisma.streamerProfile.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (!profile) {
    throw new Error("Streamer profile not found");
  }

  const token = generateOverlayToken();
  await prisma.streamerProfile.update({
    where: { id: profile.id },
    data: { obsOverlayToken: token, obsOverlayEnabled: true },
  });
  return token;
}
