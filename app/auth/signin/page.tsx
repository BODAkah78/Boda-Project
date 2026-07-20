"use client";

import { Card } from "@/components/ui/card";
import { NeonButton } from "@/components/ui/neon-button";
import { AuthWelcome } from "@/components/welcome/welcome-heading";
import { signInSchema } from "@/lib/validations/auth";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useState } from "react";

function SignInForm() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") ?? "/dashboard";
  const errorParam = searchParams.get("error");

  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const errorMessage =
    error ??
    (errorParam === "AccessDenied"
      ? "Access denied. Your account may be banned or blocked."
      : errorParam
        ? "Authentication failed. Please try again."
        : null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const parsed = signInSchema.safeParse({
      agreedToTerms: agreedToTerms || undefined,
    });

    if (!parsed.success) {
      setError(
        parsed.error.flatten().fieldErrors.agreedToTerms?.[0] ??
          "You must agree to the Terms of Service and Privacy Policy"
      );
      return;
    }

    setIsLoading(true);
    try {
      sessionStorage.setItem("tipper_terms_acknowledged", "true");
      await signIn("google", { callbackUrl });
    } catch {
      setError("Unable to start Google sign-in. Please try again.");
      setIsLoading(false);
    }
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-12">
      <Card glow className="w-full max-w-md">
        <AuthWelcome />
        <p className="mb-6 text-center text-sm text-zinc-500">
          Sign in with Google to continue
        </p>

        {errorMessage ? (
          <div
            role="alert"
            className="mb-6 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300"
          >
            {errorMessage}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-neon/20 bg-black/30 p-4 transition hover:border-neon/40">
            <input
              type="checkbox"
              checked={agreedToTerms}
              onChange={(e) => setAgreedToTerms(e.target.checked)}
              className="mt-1 h-4 w-4 accent-neon"
              required
            />
            <span className="text-sm leading-relaxed text-zinc-300">
              I agree to the{" "}
              <Link href="/legal/terms" className="text-neon hover:underline">
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link href="/legal/privacy" className="text-neon hover:underline">
                Privacy Policy
              </Link>
              .
            </span>
          </label>

          <NeonButton
            type="submit"
            className="w-full"
            disabled={!agreedToTerms}
            isLoading={isLoading}
            variant="outline"
          >
            Continue with Google
          </NeonButton>
        </form>
      </Card>
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center text-neon">
          Loading…
        </div>
      }
    >
      <SignInForm />
    </Suspense>
  );
}
