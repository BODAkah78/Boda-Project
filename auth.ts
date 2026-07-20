import NextAuth from "next-auth";
import type { KycStatus, Role } from "@prisma/client";
import { authConfig } from "@/auth.config";
import { prisma } from "@/lib/prisma";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  callbacks: {
    ...authConfig.callbacks,

    /**
     * Security gate:
     * - Google only
     * - Banned users → /banned
     * - New / incomplete users get a provisional JWT until terms are accepted
     *   and the User record is created on /auth/register
     */
    async signIn({ user, account }) {
      if (account?.provider !== "google") {
        return false;
      }

      if (!user.email) {
        return "/auth/error?error=EmailRequired";
      }

      const existingUser = await prisma.user.findUnique({
        where: { email: user.email },
        select: {
          agreedToTerms: true,
          isBanned: true,
        },
      });

      if (existingUser?.isBanned) {
        return "/banned";
      }

      // Existing fully registered users must have agreed to terms
      if (existingUser && !existingUser.agreedToTerms) {
        return true; // provisional — forced to /auth/register by middleware
      }

      // New Google users: allow provisional session, create User after terms
      return true;
    },

    async jwt({ token, user, account, trigger }) {
      const email =
        (typeof token.email === "string" && token.email) ||
        user?.email ||
        undefined;

      if (
        (account && user?.email) ||
        trigger === "update" ||
        (!token.id && email)
      ) {
        if (!email) {
          return token;
        }

        const dbUser = await prisma.user.findUnique({
          where: { email },
          select: {
            id: true,
            role: true,
            tipperId: true,
            kycStatus: true,
            isBanned: true,
            agreedToTerms: true,
            email: true,
            name: true,
            image: true,
          },
        });

        if (!dbUser) {
          token.needsRegistration = true;
          token.id = "";
          token.role = "USER" as Role;
          token.tipperId = "";
          token.kycStatus = "NOT_SUBMITTED" as KycStatus;
          token.isBanned = false;
          token.agreedToTerms = false;
          token.email = user?.email ?? email;
          token.name = user?.name ?? token.name;
          token.picture = user?.image ?? token.picture;
          return token;
        }

        token.needsRegistration = !dbUser.agreedToTerms;
        token.id = dbUser.id;
        token.role = dbUser.role;
        token.tipperId = dbUser.tipperId;
        token.kycStatus = dbUser.kycStatus;
        token.isBanned = dbUser.isBanned;
        token.agreedToTerms = dbUser.agreedToTerms;
        token.email = dbUser.email;
        token.name = dbUser.name;
        token.picture = dbUser.image;
        return token;
      }

      if (token.id && typeof token.id === "string" && token.id.length > 0) {
        const dbUser = await prisma.user.findUnique({
          where: { id: token.id },
          select: {
            role: true,
            tipperId: true,
            kycStatus: true,
            isBanned: true,
            agreedToTerms: true,
          },
        });

        if (dbUser) {
          token.role = dbUser.role;
          token.tipperId = dbUser.tipperId;
          token.kycStatus = dbUser.kycStatus;
          token.isBanned = dbUser.isBanned;
          token.agreedToTerms = dbUser.agreedToTerms;
          token.needsRegistration = !dbUser.agreedToTerms;
        }
      }

      return token;
    },

    async redirect({ url, baseUrl }) {
      if (url === baseUrl || url === `${baseUrl}/`) {
        return `${baseUrl}/dashboard`;
      }

      if (url.startsWith("/")) {
        return `${baseUrl}${url}`;
      }

      try {
        if (new URL(url).origin === baseUrl) {
          return url;
        }
      } catch {
        return baseUrl;
      }

      return baseUrl;
    },
  },
});
