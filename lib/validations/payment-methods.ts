import { z } from "zod";

/**
 * Shared validation for Vodafone Cash / InstaPay / Meeza.
 * Used by both streamer payouts and supporter tipping wallets.
 */
export const paymentMethodsSchema = z
  .object({
    vodafoneCash: z
      .string()
      .trim()
      .refine(
        (v) => v === "" || /^01[0125][0-9]{8}$/.test(v),
        "Vodafone Cash must be a valid Egyptian mobile (11 digits)"
      )
      .optional()
      .default(""),
    instapayAddress: z
      .string()
      .trim()
      .refine(
        (v) => v === "" || (v.length >= 3 && v.length <= 120),
        "InstaPay address must be 3–120 characters"
      )
      .optional()
      .default(""),
    meezaCardNumber: z
      .string()
      .trim()
      .transform((v) => v.replace(/\s+/g, ""))
      .refine(
        (v) => v === "" || /^[0-9]{16}$/.test(v),
        "Meeza card number must be 16 digits"
      )
      .optional()
      .default(""),
  })
  .superRefine((data, ctx) => {
    const hasAny =
      Boolean(data.vodafoneCash) ||
      Boolean(data.instapayAddress) ||
      Boolean(data.meezaCardNumber);
    if (!hasAny) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Enter at least one payment method",
        path: ["vodafoneCash"],
      });
    }
  });

export type PaymentMethodsInput = z.infer<typeof paymentMethodsSchema>;

export const paymentMethodsPurposeSchema = z.enum(["payout", "tipping"]);

/** @deprecated Use paymentMethodsSchema */
export const payoutMethodsSchema = paymentMethodsSchema;
