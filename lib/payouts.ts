import type { PrismaClient } from "@prisma/client";
import {
  MAX_PAYOUT_AMOUNT_EGP,
  roundMoney,
  validateDailyPayoutLimit,
} from "@/lib/tiers";

/**
 * Returns the start/end of the UTC calendar day for a given date.
 */
export function getUtcDayBounds(date: Date = new Date()): {
  start: Date;
  end: Date;
} {
  const start = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);
  return { start, end };
}

/**
 * Sums PENDING + PROCESSED payout amounts for a streamer within a UTC day.
 * FAILED requests do not count toward the daily limit.
 */
export async function getDailyPayoutTotal(
  prisma: PrismaClient,
  streamerProfileId: string,
  date: Date = new Date()
): Promise<number> {
  const { start, end } = getUtcDayBounds(date);

  const aggregate = await prisma.payoutRequest.aggregate({
    where: {
      streamerId: streamerProfileId,
      status: { in: ["PENDING", "PROCESSED"] },
      createdAt: {
        gte: start,
        lt: end,
      },
    },
    _sum: {
      amount: true,
    },
  });

  return roundMoney(aggregate._sum.amount ?? 0);
}

/**
 * Validates a payout amount against both the per-request and daily 5,000 EGP caps.
 */
export async function assertPayoutWithinLimits(
  prisma: PrismaClient,
  streamerProfileId: string,
  amount: number,
  date: Date = new Date()
): Promise<{ ok: true } | { ok: false; error: string }> {
  const dailyTotal = await getDailyPayoutTotal(prisma, streamerProfileId, date);
  const error = validateDailyPayoutLimit(amount, dailyTotal);

  if (error) {
    return { ok: false, error };
  }

  return { ok: true };
}

export function getRemainingDailyPayoutAllowance(dailyTotal: number): number {
  return roundMoney(Math.max(0, MAX_PAYOUT_AMOUNT_EGP - dailyTotal));
}
