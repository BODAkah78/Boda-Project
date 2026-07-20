import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const type = request.nextUrl.searchParams.get("type") ?? "sent";
  const page = Math.max(1, Number(request.nextUrl.searchParams.get("page") ?? "1"));
  const pageSize = 10;
  const skip = (page - 1) * pageSize;

  if (type === "received") {
    if (session.user.role !== "STREAMER") {
      return NextResponse.json(
        { error: "Only streamers can view received donations." },
        { status: 403 }
      );
    }

    const [donations, total] = await Promise.all([
      prisma.donation.findMany({
        where: { streamerId: session.user.id },
        orderBy: { createdAt: "desc" },
        skip,
        take: pageSize,
        select: {
          id: true,
          amount: true,
          message: true,
          isAnonymous: true,
          status: true,
          createdAt: true,
          streamerPayoutAmount: true,
          donor: {
            select: { tipperId: true, name: true, image: true },
          },
        },
      }),
      prisma.donation.count({ where: { streamerId: session.user.id } }),
    ]);

    return NextResponse.json({
      donations: donations.map((d) => ({
        ...d,
        donor: d.isAnonymous
          ? { tipperId: "anonymous", name: "Anonymous", image: null }
          : d.donor,
      })),
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
    });
  }

  const [donations, total] = await Promise.all([
    prisma.donation.findMany({
      where: { donorId: session.user.id },
      orderBy: { createdAt: "desc" },
      skip,
      take: pageSize,
      select: {
        id: true,
        amount: true,
        message: true,
        status: true,
        createdAt: true,
        streamer: {
          select: { tipperId: true, name: true, image: true },
        },
      },
    }),
    prisma.donation.count({ where: { donorId: session.user.id } }),
  ]);

  return NextResponse.json({
    donations,
    page,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize),
  });
}
