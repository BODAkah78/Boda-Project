import { handlers } from "@/auth";
import {
  AUTH_RATE_LIMIT,
  getClientIp,
  rateLimit,
  rateLimitHeaders,
} from "@/lib/rate-limit";
import { NextRequest, NextResponse } from "next/server";

async function withRateLimit(
  request: NextRequest,
  handler: (req: NextRequest) => Promise<Response>
): Promise<Response> {
  const ip = getClientIp(request);
  const result = rateLimit(`auth:${ip}`, AUTH_RATE_LIMIT);

  if (!result.success) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      {
        status: 429,
        headers: rateLimitHeaders(result),
      }
    );
  }

  const response = await handler(request);
  const headers = new Headers(response.headers);

  for (const [key, value] of Object.entries(rateLimitHeaders(result))) {
    headers.set(key, value);
  }

  return new NextResponse(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export async function GET(request: NextRequest) {
  return withRateLimit(request, handlers.GET);
}

export async function POST(request: NextRequest) {
  return withRateLimit(request, handlers.POST);
}
