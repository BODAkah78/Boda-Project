/**
 * In-memory rate limiter for authentication and registration endpoints.
 * Suitable for single-instance deployments. Replace with Redis for multi-instance.
 */

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

interface RateLimitOptions {
  /** Maximum requests allowed within the window */
  limit: number;
  /** Window duration in milliseconds */
  windowMs: number;
}

interface RateLimitResult {
  success: boolean;
  remaining: number;
  resetAt: number;
  limit: number;
}

const store = new Map<string, RateLimitEntry>();

const CLEANUP_INTERVAL_MS = 60_000;
let lastCleanup = Date.now();

function cleanupExpiredEntries(now: number): void {
  if (now - lastCleanup < CLEANUP_INTERVAL_MS) {
    return;
  }

  lastCleanup = now;

  store.forEach((entry, key) => {
    if (entry.resetAt <= now) {
      store.delete(key);
    }
  });
}

export function rateLimit(
  identifier: string,
  options: RateLimitOptions
): RateLimitResult {
  const now = Date.now();
  cleanupExpiredEntries(now);

  const key = identifier;
  const existing = store.get(key);

  if (!existing || existing.resetAt <= now) {
    const resetAt = now + options.windowMs;
    store.set(key, { count: 1, resetAt });

    return {
      success: true,
      remaining: options.limit - 1,
      resetAt,
      limit: options.limit,
    };
  }

  if (existing.count >= options.limit) {
    return {
      success: false,
      remaining: 0,
      resetAt: existing.resetAt,
      limit: options.limit,
    };
  }

  existing.count += 1;
  store.set(key, existing);

  return {
    success: true,
    remaining: options.limit - existing.count,
    resetAt: existing.resetAt,
    limit: options.limit,
  };
}

/** Auth endpoints: 10 requests per minute per IP */
export const AUTH_RATE_LIMIT: RateLimitOptions = {
  limit: 10,
  windowMs: 60_000,
};

/** Registration endpoint: 5 requests per 15 minutes per IP */
export const REGISTER_RATE_LIMIT: RateLimitOptions = {
  limit: 5,
  windowMs: 15 * 60_000,
};

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp;

  return "unknown";
}

export function rateLimitHeaders(result: RateLimitResult): HeadersInit {
  return {
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(Math.ceil(result.resetAt / 1000)),
    ...(result.success
      ? {}
      : {
          "Retry-After": String(
            Math.max(1, Math.ceil((result.resetAt - Date.now()) / 1000))
          ),
        }),
  };
}
