import { searchStreamers } from "@/lib/streamers";
import { NextRequest, NextResponse } from "next/server";

/** Alias route for `/api/streamers/search?q=` */
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q") ?? "";

  try {
    const streamers = await searchStreamers(q, 24);
    return NextResponse.json({ results: streamers, query: q });
  } catch (error) {
    console.error("Streamer search failed:", error);
    return NextResponse.json(
      { error: "Failed to search streamers." },
      { status: 500 }
    );
  }
}
