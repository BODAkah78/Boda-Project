import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import {
  getClientIp,
  rateLimit,
  rateLimitHeaders,
  REGISTER_RATE_LIMIT,
} from "@/lib/rate-limit";
import {
  generateTipperIdFromName,
  registerSchema,
} from "@/lib/validations/auth";
import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const limitResult = rateLimit(`register:${ip}`, REGISTER_RATE_LIMIT);

  if (!limitResult.success) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please try again later." },
      {
        status: 429,
        headers: rateLimitHeaders(limitResult),
      }
    );
  }

  const session = await auth();

  // Registration requires a Google OAuth session with email, but no User record yet.
  // After Google sign-in for new users, NextAuth redirects to /register with a
  // provisional JWT that may not yet have a Tipper user id.
  const email = session?.user?.email;

  if (!email) {
    return NextResponse.json(
      { error: "You must sign in with Google before registering." },
      { status: 401, headers: rateLimitHeaders(limitResult) }
    );
  }

  const existingUser = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existingUser) {
    return NextResponse.json(
      { error: "An account with this email already exists." },
      { status: 409, headers: rateLimitHeaders(limitResult) }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body." },
      { status: 400, headers: rateLimitHeaders(limitResult) }
    );
  }

  const parsed = registerSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed.",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400, headers: rateLimitHeaders(limitResult) }
    );
  }

  const { name, agreedToTerms, bio } = parsed.data;
  let tipperId = parsed.data.tipperId;

  if (!tipperId) {
    tipperId = generateTipperIdFromName(name);
  }

  // Ensure tipperId uniqueness with bounded retries
  for (let attempt = 0; attempt < 5; attempt++) {
    const collision = await prisma.user.findUnique({
      where: { tipperId },
      select: { id: true },
    });

    if (!collision) break;

    tipperId = generateTipperIdFromName(name);
  }

  try {
    const user = await prisma.user.create({
      data: {
        email,
        name,
        image: session.user?.image ?? null,
        tipperId,
        bio: bio || null,
        agreedToTerms,
        role: "USER",
        kycStatus: "NOT_SUBMITTED",
        isBanned: false,
        isDonorVerified: false,
      },
      select: {
        id: true,
        email: true,
        name: true,
        tipperId: true,
        role: true,
        agreedToTerms: true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        user,
        message: "Registration complete. Redirecting to dashboard.",
      },
      { status: 201, headers: rateLimitHeaders(limitResult) }
    );
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "Tipper ID or email is already taken." },
        { status: 409, headers: rateLimitHeaders(limitResult) }
      );
    }

    console.error("Registration error:", error);
    return NextResponse.json(
      { error: "Failed to create account. Please try again." },
      { status: 500, headers: rateLimitHeaders(limitResult) }
    );
  }
}
