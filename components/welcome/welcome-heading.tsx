"use client";

import { useT } from "@/components/i18n/locale-provider";
import { cn } from "@/lib/utils";

/** Auth / signup hero — title + message (i18n + RTL-safe). */
export function AuthWelcome({ className }: { className?: string }) {
  const t = useT();

  return (
    <div className={cn("mb-8 text-center", className)}>
      <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-[#A855F7]">
        Tipper
      </p>
      <h1 className="mt-2 font-display text-2xl font-bold tracking-wide text-white text-neon-glow sm:text-3xl">
        {t("welcome.welcome_title")}
      </h1>
      <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-zinc-400">
        {t("welcome.welcome_message")}
      </p>
      <div className="mx-auto mt-4 h-px w-24 bg-gradient-to-r from-transparent via-[#A855F7] to-transparent" />
    </div>
  );
}

/** Dashboard greeting with display name. */
export function DashboardWelcome({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const t = useT();
  const greeting = t("welcome.welcome_back").replace("{name}", name);

  return (
    <div className={cn(className)}>
      <h1 className="font-display text-3xl font-bold text-white">
        <span className="text-[#A855F7] text-neon-glow">{greeting}</span>
      </h1>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-zinc-400">
        {t("welcome.welcome_message")}
      </p>
      <div className="mt-4 h-px w-28 bg-gradient-to-r from-[#A855F7]/80 via-red-500/50 to-transparent rtl:bg-gradient-to-l" />
    </div>
  );
}
