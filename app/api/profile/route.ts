import { auth } from "@/auth";
import { encryptPayoutMethodsBundle } from "@/lib/crypto";
import { ensureOverlayToken } from "@/lib/overlay-token";
import { prisma } from "@/lib/prisma";
import { TIPPER_ID_MIN_LENGTH } from "@/lib/tiers";
import { RESERVED_PATHS } from "@/lib/utils";
import { payoutMethodsSchema } from "@/lib/validations/payout-methods";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const socialLinkSchema = z.object({
  platform: z.string().trim().min(1).max(40),
  url: z.string().trim().url().max(500),
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  bio: z.string().trim().max(500).optional().nullable(),
  tipperId: z
    .string()
    .trim()
    .min(TIPPER_ID_MIN_LENGTH)
    .max(30)
    .regex(/^[a-zA-Z0-9_]+$/)
    .transform((v) => v.toLowerCase())
    .optional(),
  image: z
    .string()
    .trim()
    .max(2_000_000)
    .optional()
    .nullable()
    .or(z.literal("")),
  socialLinks: z.array(socialLinkSchema).max(10).optional(),
  streamerOptOutLeaderboard: z.boolean().optional(),
  obsOverlayEnabled: z.boolean().optional(),
  payoutMethods: payoutMethodsSchema.optional(),
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      email: true,
      name: true,
      image: true,
      tipperId: true,
      bio: true,
      role: true,
      kycStatus: true,
      isDonorVerified: true,
      socialLinks: true,
      streamerProfile: {
        select: {
          tier: true,
          totalEarnings: true,
          optOutLeaderboard: true,
          obsOverlayEnabled: true,
          customBadge: true,
        },
      },
      bonusPoints: {
        select: { points: true, reason: true, createdAt: true },
        orderBy: { createdAt: "desc" },
        take: 20,
      },
    },
  });

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const bonusTotal = user.bonusPoints.reduce((sum, b) => sum + b.points, 0);

  return NextResponse.json({ user, bonusTotal });
}

export async function PATCH(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const data = parsed.data;

  if (data.tipperId) {
    if (RESERVED_PATHS.has(data.tipperId)) {
      return NextResponse.json(
        { error: "This Tipper ID is reserved." },
        { status: 400 }
      );
    }

    const taken = await prisma.user.findFirst({
      where: {
        tipperId: data.tipperId,
        NOT: { id: session.user.id },
      },
      select: { id: true },
    });

    if (taken) {
      return NextResponse.json(
        { error: "Tipper ID is already taken." },
        { status: 409 }
      );
    }
  }

  const imageValue =
    data.image === "" || data.image === undefined ? undefined : data.image;

  // Allow data URLs for small avatar uploads from the dashboard
  let imageToSave: string | null | undefined = imageValue;
  if (typeof data.image === "string" && data.image.startsWith("data:image/")) {
    imageToSave = data.image;
  }

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: session.user.id },
        data: {
          ...(data.name !== undefined ? { name: data.name } : {}),
          ...(data.bio !== undefined ? { bio: data.bio } : {}),
          ...(data.tipperId !== undefined ? { tipperId: data.tipperId } : {}),
          ...(imageToSave !== undefined ? { image: imageToSave } : {}),
        },
        select: {
          id: true,
          tipperId: true,
          name: true,
          bio: true,
          image: true,
          role: true,
        },
      });

      if (data.socialLinks) {
        await tx.socialLink.deleteMany({ where: { userId: session.user.id } });
        if (data.socialLinks.length > 0) {
          await tx.socialLink.createMany({
            data: data.socialLinks.map((link) => ({
              userId: session.user.id,
              platform: link.platform.toLowerCase(),
              url: link.url,
            })),
          });
        }
      }

      if (
        user.role === "STREAMER" &&
        (data.streamerOptOutLeaderboard !== undefined ||
          data.obsOverlayEnabled !== undefined ||
          data.payoutMethods !== undefined)
      ) {
        let encryptedPayout: string | null | undefined;
        if (data.payoutMethods !== undefined) {
          encryptedPayout = encryptPayoutMethodsBundle({
            vodafone_cash: data.payoutMethods.vodafoneCash,
            instapay: data.payoutMethods.instapayAddress,
            meeza: data.payoutMethods.meezaCardNumber,
          });
          if (!encryptedPayout) {
            throw new Error("PAYOUT_METHODS_EMPTY");
          }
        }

        await tx.streamerProfile.updateMany({
          where: { userId: session.user.id },
          data: {
            ...(data.streamerOptOutLeaderboard !== undefined
              ? { optOutLeaderboard: data.streamerOptOutLeaderboard }
              : {}),
            ...(data.obsOverlayEnabled !== undefined
              ? { obsOverlayEnabled: data.obsOverlayEnabled }
              : {}),
            ...(encryptedPayout !== undefined
              ? { payoutMethod: encryptedPayout }
              : {}),
          },
        });
      } else if (data.payoutMethods !== undefined && user.role !== "STREAMER") {
        throw new Error("NOT_STREAMER");
      }

      return user;
    });

    if (updated.role === "STREAMER" && data.obsOverlayEnabled === true) {
      await ensureOverlayToken(session.user.id);
    }

    return NextResponse.json({ success: true, user: updated });
  } catch (error) {
    if (error instanceof Error && error.message === "PAYOUT_METHODS_EMPTY") {
      return NextResponse.json(
        { error: "Enter at least one payout method." },
        { status: 400 }
      );
    }
    if (error instanceof Error && error.message === "NOT_STREAMER") {
      return NextResponse.json(
        { error: "Only streamers can save payout methods." },
        { status: 403 }
      );
    }
    throw error;
  }
}
