import { logAdminAction, requireAdmin } from "@/lib/admin";
import {
  DEFAULT_PLATFORM_CONFIG,
  getPlatformConfig,
  savePlatformConfig,
  type PlatformConfig,
} from "@/lib/settings";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const config = await getPlatformConfig();
  return NextResponse.json({ config, defaults: DEFAULT_PLATFORM_CONFIG });
}

export async function PUT(request: NextRequest) {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as {
    config?: PlatformConfig;
  } | null;

  if (!body?.config) {
    return NextResponse.json({ error: "Missing config" }, { status: 400 });
  }

  const merged: PlatformConfig = {
    ...DEFAULT_PLATFORM_CONFIG,
    ...body.config,
    commissionRates: {
      ...DEFAULT_PLATFORM_CONFIG.commissionRates,
      ...body.config.commissionRates,
    },
    gatewayFees: {
      ...DEFAULT_PLATFORM_CONFIG.gatewayFees,
      ...body.config.gatewayFees,
    },
  };

  await savePlatformConfig(merged);
  await logAdminAction({
    adminId: session.user.id,
    action: "settings.update",
    details: { config: merged },
  });

  return NextResponse.json({ success: true, config: merged });
}
