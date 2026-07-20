import { auth } from "@/auth";
import {
  decryptPaymentMethodsToForm,
  EMPTY_PAYMENT_METHODS,
  encryptPaymentMethods,
  type PaymentMethodsFormValues,
} from "@/lib/payment-methods";
import { prisma } from "@/lib/prisma";
import {
  paymentMethodsPurposeSchema,
  paymentMethodsSchema,
} from "@/lib/validations/payment-methods";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

/**
 * GET — return decrypted payment/payout methods for the logged-in user.
 * Query: ?purpose=tipping|payout (default tipping)
 */
export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id || session.user.needsRegistration) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const purposeParam =
    request.nextUrl.searchParams.get("purpose") ?? "tipping";
  const purposeParsed = paymentMethodsPurposeSchema.safeParse(purposeParam);
  if (!purposeParsed.success) {
    return NextResponse.json({ error: "Invalid purpose" }, { status: 400 });
  }
  const purpose = purposeParsed.data;

  if (purpose === "payout") {
    if (session.user.role !== "STREAMER") {
      return NextResponse.json(
        { error: "Only streamers have payout methods." },
        { status: 403 }
      );
    }

    const profile = await prisma.streamerProfile.findUnique({
      where: { userId: session.user.id },
      select: { payoutMethod: true },
    });

    return NextResponse.json({
      purpose,
      methods: safeDecrypt(profile?.payoutMethod),
    });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { paymentMethods: true },
  });

  return NextResponse.json({
    purpose,
    methods: safeDecrypt(user?.paymentMethods),
  });
}

/**
 * PATCH — encrypt and persist payment methods.
 * Body: { purpose: "tipping"|"payout", methods: { vodafoneCash, instapayAddress, meezaCardNumber } }
 *
 * - tipping → User.paymentMethods (all roles)
 * - payout  → StreamerProfile.payoutMethod (STREAMER only)
 */
export async function PATCH(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id || session.user.needsRegistration) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const purposeOnly = z
    .object({ purpose: paymentMethodsPurposeSchema })
    .safeParse(body);
  if (!purposeOnly.success) {
    return NextResponse.json(
      { error: "purpose must be tipping or payout" },
      { status: 400 }
    );
  }

  const methodsRaw =
    typeof body === "object" &&
    body !== null &&
    "methods" in body
      ? (body as { methods: unknown }).methods
      : body;

  const methodsParsed = paymentMethodsSchema.safeParse(methodsRaw);
  if (!methodsParsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        issues: methodsParsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const purpose = purposeOnly.data.purpose;
  const methods = methodsParsed.data;
  const encrypted = encryptPaymentMethods(methods);

  if (!encrypted) {
    return NextResponse.json(
      { error: "Enter at least one payment method." },
      { status: 400 }
    );
  }

  if (purpose === "payout") {
    if (session.user.role !== "STREAMER") {
      return NextResponse.json(
        { error: "Only streamers can save payout methods." },
        { status: 403 }
      );
    }

    const updated = await prisma.streamerProfile.updateMany({
      where: { userId: session.user.id },
      data: { payoutMethod: encrypted },
    });

    if (updated.count === 0) {
      return NextResponse.json(
        { error: "Streamer profile not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      purpose,
      methods: formFromInput(methods),
    });
  }

  await prisma.user.update({
    where: { id: session.user.id },
    data: { paymentMethods: encrypted },
  });

  return NextResponse.json({
    success: true,
    purpose,
    methods: formFromInput(methods),
  });
}

function safeDecrypt(
  ciphertext: string | null | undefined
): PaymentMethodsFormValues {
  if (!ciphertext) return { ...EMPTY_PAYMENT_METHODS };
  try {
    return decryptPaymentMethodsToForm(ciphertext);
  } catch {
    return { ...EMPTY_PAYMENT_METHODS };
  }
}

function formFromInput(methods: {
  vodafoneCash: string;
  instapayAddress: string;
  meezaCardNumber: string;
}): PaymentMethodsFormValues {
  return {
    vodafoneCash: methods.vodafoneCash,
    instapayAddress: methods.instapayAddress,
    meezaCardNumber: methods.meezaCardNumber,
  };
}
