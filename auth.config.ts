import type { NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";

type Role = "USER" | "STREAMER" | "SUPER_ADMIN";
type KycStatus = "NOT_SUBMITTED" | "PENDING" | "VERIFIED" | "REJECTED";

/**
 * Edge-compatible Auth.js config used by middleware.
 * Prisma-backed signIn/jwt callbacks live in auth.ts (Node runtime only).
 * Do not import @prisma/client here — it is not Edge-safe.
 */
export const authConfig = {
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },
  pages: {
    signIn: "/auth/signin",
    error: "/auth/error",
  },
  trustHost: true,
  callbacks: {
    /**
     * Maps JWT claims → session for Edge middleware (no DB access).
     * Token is written by auth.ts jwt callback in the Node runtime.
     */
    async session({ session, token }) {
      if (session.user) {
        session.user.id = typeof token.id === "string" ? token.id : "";
        session.user.role = (token.role as Role) ?? "USER";
        session.user.tipperId =
          typeof token.tipperId === "string" ? token.tipperId : "";
        session.user.kycStatus =
          (token.kycStatus as KycStatus) ?? "NOT_SUBMITTED";
        session.user.isBanned = Boolean(token.isBanned);
        session.user.agreedToTerms = Boolean(token.agreedToTerms);
        session.user.needsRegistration = Boolean(token.needsRegistration);
      }

      return session;
    },
  },
} satisfies NextAuthConfig;
