import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const kycSchema = z.object({
  idImageUrl: z.string().trim().url("A valid image URL is required"),
});

export async function POST(request: NextRequest) {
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

  const parsed = kycSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten().fieldErrors.idImageUrl?.[0] ?? "Invalid input" },
      { status: 400 }
    );
  }

  const { idImageUrl } = parsed.data;

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: session.user.id },
      data: {
        nationalIdImageUrl: idImageUrl,
        kycStatus: "PENDING",
      },
    });

    const profile = await tx.streamerProfile.findUnique({
      where: { userId: session.user.id },
      select: { id: true },
    });

    await tx.nationalIdDocument.create({
      data: {
        userId: session.user.id,
        streamerProfileId: profile?.id,
        imageUrl: idImageUrl,
        status: "PENDING",
        remarks: "Submitted via dashboard",
      },
    });

    await tx.donorVerification.create({
      data: {
        donorId: session.user.id,
        idImageUrl,
        status: "PENDING",
        remarks: "Donor verification request",
      },
    });
  });

  return NextResponse.json({
    success: true,
    message: "KYC documents submitted. Status is now PENDING.",
  });
}
