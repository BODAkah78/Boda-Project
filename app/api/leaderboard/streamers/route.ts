import { getTopStreamers } from "@/lib/leaderboard";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rows = await getTopStreamers(50);
    return NextResponse.json({
      rows,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Top streamers leaderboard failed:", error);
    return NextResponse.json(
      { error: "Failed to load streamer leaderboard." },
      { status: 500 }
    );
  }
}
