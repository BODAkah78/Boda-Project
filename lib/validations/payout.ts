import { z } from "zod";
import { MAX_PAYOUT_AMOUNT_EGP, MIN_PAYOUT_AMOUNT_EGP } from "@/lib/tiers";
import { egpAmountSchema } from "@/lib/validations/money";

export const payoutAmountSchema = egpAmountSchema({
  min: MIN_PAYOUT_AMOUNT_EGP,
  minMessage: `Minimum payout is ${MIN_PAYOUT_AMOUNT_EGP} EGP`,
  max: MAX_PAYOUT_AMOUNT_EGP,
  maxMessage: `Maximum payout request is ${MAX_PAYOUT_AMOUNT_EGP} EGP`,
});

export const createPayoutRequestSchema = z.object({
  amount: payoutAmountSchema,
  scheduledDate: z
    .string()
    .datetime({ message: "Scheduled date must be an ISO datetime string" })
    .optional()
    .transform((value) => (value ? new Date(value) : undefined)),
});

export type CreatePayoutRequestInput = z.infer<
  typeof createPayoutRequestSchema
>;
