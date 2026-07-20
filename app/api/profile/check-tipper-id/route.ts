import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { TIPPER_ID_MIN_LENGTH } from "@/lib/tiers";
import { RESERVED_PATHS } from "@/lib/utils";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const tipperId = (request.nextUrl.searchParams.get("tipperId") ?? "")
    .trim()
    .toLowerCase();

  if (tipperId.length < TIPPER_ID_MIN_LENGTH) {
    return NextResponse.json({
      available: false,
      reason: `Must be at least ${TIPPER_ID_MIN_LENGTH} characters`,
    });
  }

  if (!/^[a-z0-9_]+$/.test(tipperId)) {
    return NextResponse.json({
      available: false,
      reason: "Only letters, numbers, and underscores",
    });
  }

  if (RESERVED_PATHS.has(tipperId)) {
    return NextResponse.json({
      available: false,
      reason: "This ID is reserved",
    });
  }

  const session = await auth();

  const existing = await prisma.user.findUnique({
    where: { tipperId },
    select: { id: true },
  });

  if (existing && existing.id !== session?.user?.id) {
    return NextResponse.json({ available: false, reason: "Already taken" });
  }

  return NextResponse.json({ available: true });
}
