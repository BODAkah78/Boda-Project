"use client";

import { Card } from "@/components/ui/card";
import { NeonButton } from "@/components/ui/neon-button";
import { AuthWelcome } from "@/components/welcome/welcome-heading";
import {
  generateTipperIdFromName,
  registerSchema,
} from "@/lib/validations/auth";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";

export default function RegisterPage() {
  const router = useRouter();
  const { data: session, status, update } = useSession();

  const defaultName = session?.user?.name ?? "";
  const suggestedTipperId = useMemo(
    () => generateTipperIdFromName(defaultName || "tipper"),
    [defaultName]
  );

  const [name, setName] = useState("");
  const [tipperId, setTipperId] = useState("");
  const [bio, setBio] = useState("");
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/auth/signin");
      return;
    }

    if (status === "authenticated" && session?.user) {
      if (session.user.id && !session.user.needsRegistration) {
        router.replace("/dashboard");
        return;
      }

      if (!initialized) {
        setName(session.user.name ?? "");
        setTipperId(suggestedTipperId);
        setInitialized(true);
      }
    }
  }, [status, session, router, suggestedTipperId, initialized]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});

    const parsed = registerSchema.safeParse({
      name,
      tipperId,
      bio,
      agreedToTerms: agreedToTerms || undefined,
    });

    if (!parsed.success) {
      setFieldErrors(
        parsed.error.flatten().fieldErrors as Record<string, string[]>
      );
      setError("Please fix the highlighted fields.");
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const data = (await response.json()) as {
        error?: string;
        issues?: Record<string, string[]>;
      };

      if (!response.ok) {
        if (data.issues) setFieldErrors(data.issues);
        setError(data.error ?? "Registration failed.");
        setIsLoading(false);
        return;
      }

      await update();
      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setIsLoading(false);
    }
  }

  if (status === "loading" || !initialized) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-neon">
        Loading registration…
      </div>
    );
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-12">
      <Card glow className="w-full max-w-lg">
        <AuthWelcome />
        <p className="mb-6 text-center text-sm text-zinc-500">
          Complete your account for{" "}
          <span className="text-[#A855F7]">{session?.user?.email}</span>
        </p>

        {error ? (
          <div
            role="alert"
            className="mb-6 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300"
          >
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div>
            <label htmlFor="name" className="mb-1.5 block text-sm text-zinc-300">
              Display name
            </label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-neon/25 bg-black/40 px-4 py-2.5 text-white outline-none focus:border-neon focus:shadow-neon-sm"
              required
            />
            {fieldErrors.name?.[0] ? (
              <p className="mt-1 text-xs text-red-400">{fieldErrors.name[0]}</p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="tipperId"
              className="mb-1.5 block text-sm text-zinc-300"
            >
              Tipper ID
            </label>
            <div className="flex items-center gap-2">
              <span className="text-neon">@</span>
              <input
                id="tipperId"
                type="text"
                value={tipperId}
                onChange={(e) => setTipperId(e.target.value.toLowerCase())}
                minLength={4}
                maxLength={30}
                className="w-full rounded-lg border border-neon/25 bg-black/40 px-4 py-2.5 text-white outline-none focus:border-neon focus:shadow-neon-sm"
                required
              />
            </div>
            {fieldErrors.tipperId?.[0] ? (
              <p className="mt-1 text-xs text-red-400">
                {fieldErrors.tipperId[0]}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="bio" className="mb-1.5 block text-sm text-zinc-300">
              Bio <span className="text-zinc-500">(optional)</span>
            </label>
            <textarea
              id="bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={500}
              rows={3}
              className="w-full resize-none rounded-lg border border-neon/25 bg-black/40 px-4 py-2.5 text-white outline-none focus:border-neon focus:shadow-neon-sm"
            />
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-neon/20 bg-black/30 p-4">
            <input
              type="checkbox"
              checked={agreedToTerms}
              onChange={(e) => setAgreedToTerms(e.target.checked)}
              className="mt-1 h-4 w-4 accent-neon"
              required
            />
            <span className="text-sm text-zinc-300">
              I agree to the Terms of Service and Privacy Policy.
            </span>
          </label>

          <NeonButton
            type="submit"
            className="w-full"
            disabled={!agreedToTerms}
            isLoading={isLoading}
          >
            Complete Registration
          </NeonButton>
        </form>
      </Card>
    </div>
  );
}
