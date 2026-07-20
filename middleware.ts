import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";
import { NextResponse } from "next/server";

const { auth } = NextAuth(authConfig);

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const user = req.auth?.user as
    | {
        id?: string;
        email?: string | null;
        role?: string;
        kycStatus?: string;
        isBanned?: boolean;
        needsRegistration?: boolean;
        agreedToTerms?: boolean;
      }
    | undefined;

  // JWT fields are populated by auth.ts callbacks (Node) and read here (Edge)
  const token = req.auth as
    | {
        id?: string;
        email?: string | null;
        role?: string;
        kycStatus?: string;
        isBanned?: boolean;
        needsRegistration?: boolean;
        agreedToTerms?: boolean;
      }
    | null;

  const id = user?.id ?? token?.id ?? "";
  const email = user?.email ?? token?.email;
  const role = user?.role ?? token?.role;
  const kycStatus = user?.kycStatus ?? token?.kycStatus;
  const isBanned = Boolean(user?.isBanned ?? token?.isBanned);
  const needsRegistration = Boolean(
    user?.needsRegistration ?? token?.needsRegistration
  );
  const hasGoogleIdentity = Boolean(email);
  const isFullyAuthenticated = Boolean(id) && !needsRegistration;

  if (pathname === "/banned" || pathname.startsWith("/auth/error")) {
    return NextResponse.next();
  }

  if (isBanned && !pathname.startsWith("/api/auth")) {
    return NextResponse.redirect(new URL("/banned", req.url));
  }

  if (
    needsRegistration &&
    !pathname.startsWith("/auth/register") &&
    !pathname.startsWith("/api/auth") &&
    !pathname.startsWith("/auth/signin")
  ) {
    return NextResponse.redirect(new URL("/auth/register", req.url));
  }

  if (pathname.startsWith("/auth/register")) {
    if (!hasGoogleIdentity) {
      return NextResponse.redirect(new URL("/auth/signin", req.url));
    }

    if (isFullyAuthenticated) {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }

    return NextResponse.next();
  }

  if (pathname.startsWith("/admin")) {
    if (!isFullyAuthenticated) {
      const signInUrl = new URL("/auth/signin", req.url);
      signInUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(signInUrl);
    }

    if (role !== "SUPER_ADMIN") {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }

    return NextResponse.next();
  }

  if (pathname.startsWith("/streamer")) {
    if (!isFullyAuthenticated) {
      const signInUrl = new URL("/auth/signin", req.url);
      signInUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(signInUrl);
    }

    if (role !== "STREAMER") {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }

    if (kycStatus !== "VERIFIED") {
      const kycUrl = new URL("/dashboard", req.url);
      kycUrl.searchParams.set("error", "kyc_required");
      return NextResponse.redirect(kycUrl);
    }

    return NextResponse.next();
  }

  if (pathname.startsWith("/dashboard")) {
    if (!isFullyAuthenticated) {
      const signInUrl = new URL("/auth/signin", req.url);
      signInUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(signInUrl);
    }

    return NextResponse.next();
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/admin/:path*",
    "/streamer/:path*",
    "/dashboard/:path*",
    "/banned",
    "/auth/register",
  ],
};
