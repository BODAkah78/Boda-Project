import {
  decryptPayoutMethodsBundle,
  encryptPayoutMethodsBundle,
  type PayoutMethodsBundle,
} from "@/lib/crypto";
import type { PaymentMethodsInput } from "@/lib/validations/payment-methods";

export type PaymentMethodsFormValues = {
  vodafoneCash: string;
  instapayAddress: string;
  meezaCardNumber: string;
};

export const EMPTY_PAYMENT_METHODS: PaymentMethodsFormValues = {
  vodafoneCash: "",
  instapayAddress: "",
  meezaCardNumber: "",
};

/** Plaintext JSON shape before AES-256-GCM encryption. */
export type PaymentMethodsJson = {
  methods: {
    vodafone_cash?: string;
    instapay?: string;
    meeza?: string;
  };
};

export function formValuesToBundle(
  input: PaymentMethodsInput | PaymentMethodsFormValues
): PayoutMethodsBundle {
  return {
    vodafone_cash: input.vodafoneCash || undefined,
    instapay: input.instapayAddress || undefined,
    meeza: input.meezaCardNumber || undefined,
  };
}

export function bundleToFormValues(
  bundle: PayoutMethodsBundle
): PaymentMethodsFormValues {
  return {
    vodafoneCash: bundle.vodafone_cash ?? "",
    instapayAddress: bundle.instapay ?? "",
    meezaCardNumber: bundle.meeza ?? "",
  };
}

export function encryptPaymentMethods(
  input: PaymentMethodsInput | PaymentMethodsFormValues
): string | null {
  return encryptPayoutMethodsBundle(formValuesToBundle(input));
}

export function decryptPaymentMethodsToForm(
  ciphertext: string
): PaymentMethodsFormValues {
  return bundleToFormValues(decryptPayoutMethodsBundle(ciphertext));
}

export function safeDecryptPaymentMethods(
  ciphertext: string | null | undefined
): PaymentMethodsFormValues {
  if (!ciphertext) return { ...EMPTY_PAYMENT_METHODS };
  try {
    return decryptPaymentMethodsToForm(ciphertext);
  } catch {
    return { ...EMPTY_PAYMENT_METHODS };
  }
}
