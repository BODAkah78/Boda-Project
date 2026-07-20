import { z } from "zod";
import { TIPPER_ID_MIN_LENGTH } from "@/lib/tiers";

const tipperIdRegex = /^[a-zA-Z0-9_]+$/;

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name must be at most 80 characters")
    .regex(
      /^[a-zA-Z0-9\s.'\-\u0600-\u06FF]+$/,
      "Name contains invalid characters"
    ),
  tipperId: z
    .string()
    .trim()
    .min(TIPPER_ID_MIN_LENGTH, `Tipper ID must be at least ${TIPPER_ID_MIN_LENGTH} characters`)
    .max(30, "Tipper ID must be at most 30 characters")
    .regex(
      tipperIdRegex,
      "Tipper ID may only contain letters, numbers, and underscores"
    )
    .transform((value) => value.toLowerCase()),
  agreedToTerms: z.literal(true, {
    errorMap: () => ({
      message: "You must agree to the Terms of Service and Privacy Policy",
    }),
  }),
  bio: z
    .string()
    .trim()
    .max(500, "Bio must be at most 500 characters")
    .optional()
    .or(z.literal("")),
});

export type RegisterInput = z.infer<typeof registerSchema>;

export const signInSchema = z.object({
  agreedToTerms: z.literal(true, {
    errorMap: () => ({
      message: "You must agree to the Terms of Service and Privacy Policy",
    }),
  }),
});

export type SignInInput = z.infer<typeof signInSchema>;

/**
 * Generates a tipperId candidate from a display name.
 * Ensures minimum length by padding with random digits if needed.
 */
export function generateTipperIdFromName(name: string): string {
  const base = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 20);

  const seed = base.length >= TIPPER_ID_MIN_LENGTH ? base : `user${base}`;
  const suffix = Math.floor(1000 + Math.random() * 9000).toString();

  return `${seed}${suffix}`.slice(0, 30);
}
