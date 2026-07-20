import { processDuePayouts } from "@/lib/payout-service";
import { NextRequest, NextResponse } from "next/server";

/**
 * Vercel Cron / manual trigger.
 * Secure with CRON_SECRET header: Authorization: Bearer <CRON_SECRET>
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");

  if (secret && authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await processDuePayouts();
  return NextResponse.json({ ok: true, ...result });
}
