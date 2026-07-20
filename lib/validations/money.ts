import { z } from "zod";

/**
 * Float-safe check that a number has at most 2 decimal places (EGP piastres).
 */
export function hasAtMostTwoDecimals(value: number): boolean {
  if (!Number.isFinite(value)) return false;
  return Math.abs(value * 100 - Math.round(value * 100)) < 1e-8;
}

type EgpAmountOptions = {
  min?: number;
  max?: number;
  minMessage?: string;
  maxMessage?: string;
  positive?: boolean;
};

/**
 * Builds a Zod EGP amount schema with optional min/max bounds.
 * Decimal refine is applied last so min/max stay on ZodNumber.
 */
export function egpAmountSchema(options: EgpAmountOptions = {}) {
  let schema = z.coerce.number({
    required_error: "Amount is required",
    invalid_type_error: "Amount must be a number",
  }).finite("Amount must be a valid number");

  if (options.positive) {
    schema = schema.positive("Amount must be greater than zero");
  }

  if (options.min !== undefined) {
    schema = schema.min(
      options.min,
      options.minMessage ?? `Amount must be at least ${options.min}`
    );
  }

  if (options.max !== undefined) {
    schema = schema.max(
      options.max,
      options.maxMessage ?? `Amount must be at most ${options.max}`
    );
  }

  return schema.refine(hasAtMostTwoDecimals, {
    message: "Amount can have at most 2 decimal places",
  });
}
