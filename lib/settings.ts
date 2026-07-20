import { prisma } from "@/lib/prisma";
import {
  DEFAULT_PLATFORM_CONFIG,
  type PlatformConfig,
} from "@/lib/settings-defaults";

export type { GatewayFeeConfig, PlatformConfig } from "@/lib/settings-defaults";
export {
  DEFAULT_PLATFORM_CONFIG,
  calculateGatewayFee,
} from "@/lib/settings-defaults";

const SETTINGS_KEY = "platform_config";

export async function getPlatformConfig(): Promise<PlatformConfig> {
  try {
    const row = await prisma.platformSettings.findUnique({
      where: { key: SETTINGS_KEY },
    });

    if (!row || typeof row.value !== "object" || row.value === null) {
      return DEFAULT_PLATFORM_CONFIG;
    }

    const stored = row.value as Partial<PlatformConfig>;
    return {
      ...DEFAULT_PLATFORM_CONFIG,
      ...stored,
      commissionRates: {
        ...DEFAULT_PLATFORM_CONFIG.commissionRates,
        ...(stored.commissionRates ?? {}),
      },
      gatewayFees: {
        ...DEFAULT_PLATFORM_CONFIG.gatewayFees,
        ...(stored.gatewayFees ?? {}),
      },
    };
  } catch {
    return DEFAULT_PLATFORM_CONFIG;
  }
}

export async function savePlatformConfig(
  config: PlatformConfig
): Promise<PlatformConfig> {
  await prisma.platformSettings.upsert({
    where: { key: SETTINGS_KEY },
    update: { value: config },
    create: { key: SETTINGS_KEY, value: config },
  });
  return config;
}
