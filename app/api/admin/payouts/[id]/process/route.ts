import { logAdminAction, requireAdmin } from "@/lib/admin";
import { processPayoutRequest } from "@/lib/payout-service";
import { NextResponse } from "next/server";

export async function POST(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const result = await processPayoutRequest(params.id, session.user.id);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  await logAdminAction({
    adminId: session.user.id,
    action: "payout.process",
    details: { payoutRequestId: params.id },
  });

  return NextResponse.json({ success: true });
}
