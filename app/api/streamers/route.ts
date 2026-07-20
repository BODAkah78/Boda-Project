import { searchStreamers } from "@/lib/streamers";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q") ?? "";
  const takeParam = Number(request.nextUrl.searchParams.get("take") ?? "24");
  const take = Number.isFinite(takeParam)
    ? Math.min(Math.max(takeParam, 1), 50)
    : 24;

  try {
    const streamers = await searchStreamers(q, take);
    return NextResponse.json({ streamers, query: q });
  } catch (error) {
    console.error("Streamer search failed:", error);
    return NextResponse.json(
      { error: "Failed to search streamers." },
      { status: 500 }
    );
  }
}
