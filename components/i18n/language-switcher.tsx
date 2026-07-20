"use client";

import { useLocale } from "@/components/i18n/locale-provider";
import { cn } from "@/lib/utils";
import type { Locale } from "@/lib/i18n/config";

export function LanguageSwitcher({
  className,
  variant = "neon",
}: {
  className?: string;
  /** neon = purple (public), admin = red accent */
  variant?: "neon" | "admin";
}) {
  const { locale, setLocale, t } = useLocale();

  const active =
    variant === "admin"
      ? "bg-red-500/20 text-red-300 shadow-[0_0_12px_rgba(239,68,68,0.35)]"
      : "bg-neon/20 text-neon shadow-[0_0_12px_rgba(168,85,247,0.4)]";

  const idle =
    variant === "admin"
      ? "text-zinc-500 hover:text-red-300"
      : "text-zinc-500 hover:text-neon";

  async function pick(next: Locale) {
    if (next === locale) return;
    await setLocale(next);
  }

  return (
    <div
      role="group"
      aria-label={t("lang.switchTo")}
      className={cn(
        "inline-flex items-center rounded-lg border p-0.5 text-xs font-display font-semibold",
        variant === "admin" ? "border-red-500/30" : "border-neon/35",
        className
      )}
    >
      <button
        type="button"
        onClick={() => void pick("ar")}
        className={cn(
          "rounded-md px-2.5 py-1 transition",
          locale === "ar" ? active : idle
        )}
      >
        {t("lang.ar")}
      </button>
      <button
        type="button"
        onClick={() => void pick("en")}
        className={cn(
          "rounded-md px-2.5 py-1 transition",
          locale === "en" ? active : idle
        )}
      >
        {t("lang.en")}
      </button>
    </div>
  );
}
