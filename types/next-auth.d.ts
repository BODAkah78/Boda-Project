import type { DefaultSession } from "next-auth";
import type { KycStatus, Role } from "@prisma/client";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: Role;
      tipperId: string;
      kycStatus: KycStatus;
      isBanned: boolean;
      agreedToTerms: boolean;
      needsRegistration: boolean;
    } & DefaultSession["user"];
  }

  interface User {
    id: string;
    role: Role;
    tipperId: string;
    kycStatus: KycStatus;
    isBanned: boolean;
    agreedToTerms: boolean;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: Role;
    tipperId: string;
    kycStatus: KycStatus;
    isBanned: boolean;
    agreedToTerms: boolean;
    needsRegistration?: boolean;
  }
}
