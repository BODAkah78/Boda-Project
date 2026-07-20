import { cn } from "@/lib/utils";
import { HTMLAttributes } from "react";

type BadgeVariant =
  | "default"
  | "neon"
  | "free"
  | "silver"
  | "gold"
  | "success"
  | "warning"
  | "danger";

const variants: Record<BadgeVariant, string> = {
  default: "border-zinc-600 bg-zinc-800/80 text-zinc-300",
  neon: "border-neon/50 bg-neon/15 text-neon shadow-neon-sm",
  free: "border-zinc-500/40 bg-zinc-700/40 text-zinc-300",
  silver: "border-slate-300/40 bg-slate-400/15 text-slate-200 shadow-silver",
  gold: "border-amber-400/50 bg-amber-400/15 text-amber-200 shadow-gold",
  success: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  warning: "border-amber-500/40 bg-amber-500/15 text-amber-200",
  danger: "border-red-500/40 bg-red-500/15 text-red-300",
};

export function Badge({
  className,
  variant = "default",
  ...props
}: HTMLAttributes<HTMLSpanElement> & { variant?: BadgeVariant }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide",
        variants[variant],
        className
      )}
      {...props}
    />
  );
}

export function tierBadgeVariant(
  tier: "FREE" | "SILVER" | "GOLD"
): BadgeVariant {
  if (tier === "GOLD") return "gold";
  if (tier === "SILVER") return "silver";
  return "free";
}
