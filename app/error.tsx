"use client";

import { NeonButton } from "@/components/ui/neon-button";
import { Card } from "@/components/ui/card";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <Card glow className="max-w-md text-center">
        <h2 className="font-display text-xl font-bold text-white">
          Something went wrong
        </h2>
        <p className="mt-2 text-sm text-zinc-400">
          {error.message || "An unexpected error occurred."}
        </p>
        <NeonButton className="mt-6" onClick={reset}>
          Try again
        </NeonButton>
      </Card>
    </div>
  );
}
