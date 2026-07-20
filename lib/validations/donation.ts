import { z } from "zod";
import {
  ANTI_WHALE_THRESHOLD_EGP,
  MAX_DONATION_AMOUNT_EGP,
  MIN_DONATION_AMOUNT_EGP,
} from "@/lib/tiers";
import { egpAmountSchema } from "@/lib/validations/money";

const paymentGatewaySchema = z.enum(["PAYMOB", "FAWRY", "INSTAPAY"]);

export const donationAmountSchema = egpAmountSchema({
  min: MIN_DONATION_AMOUNT_EGP,
  minMessage: `Minimum donation amount is ${MIN_DONATION_AMOUNT_EGP} EGP`,
  max: MAX_DONATION_AMOUNT_EGP,
  maxMessage: `Maximum donation amount is ${MAX_DONATION_AMOUNT_EGP} EGP`,
});

export const createDonationSchema = z
  .object({
    streamerId: z
      .string()
      .trim()
      .min(1, "Streamer ID is required")
      .max(128, "Streamer ID is invalid"),
    amount: donationAmountSchema,
    message: z
      .string()
      .trim()
      .max(200, "Message must be at most 200 characters")
      .optional()
      .or(z.literal("")),
    isAnonymous: z.boolean().optional().default(false),
    feeCovered: z.boolean().optional(),
    feeAbsorbed: z.boolean().optional(),
    absorbFees: z.boolean().optional(),
    gateway: paymentGatewaySchema,
  })
  .transform((data) => {
    const feeCovered = Boolean(
      data.feeCovered ?? data.absorbFees ?? data.feeAbsorbed ?? false
    );
    return {
      streamerId: data.streamerId,
      amount: data.amount,
      message: data.message,
      isAnonymous: data.isAnonymous,
      feeCovered,
      /** Kept in sync for older ledger code paths */
      feeAbsorbed: feeCovered,
      gateway: data.gateway,
    };
  });

export type CreateDonationInput = z.infer<typeof createDonationSchema>;

export function isAntiWhaleDonation(
  amount: number,
  threshold = ANTI_WHALE_THRESHOLD_EGP
): boolean {
  return amount > threshold;
}
