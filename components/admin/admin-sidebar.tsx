"use client";

import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { useT } from "@/components/i18n/locale-provider";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  CreditCard,
  Flag,
  LayoutDashboard,
  LifeBuoy,
  ScrollText,
  Settings,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/admin", labelKey: "admin.dashboard", icon: LayoutDashboard },
  { href: "/admin/streamers", labelKey: "admin.streamers", icon: Users },
  { href: "/admin/donors", labelKey: "admin.donors", icon: Users },
  { href: "/admin/flagged", labelKey: "admin.flagged", icon: Flag },
  {
    href: "/admin/verifications",
    labelKey: "admin.verifications",
    icon: AlertTriangle,
  },
  { href: "/admin/tickets", labelKey: "admin.support", icon: LifeBuoy },
  { href: "/admin/ledger", labelKey: "admin.ledger", icon: ScrollText },
  { href: "/admin/payouts", labelKey: "admin.payouts", icon: CreditCard },
  {
    href: "/admin/payment-accounts",
    labelKey: "admin.paymentAccounts",
    icon: Wallet,
  },
  { href: "/admin/settings", labelKey: "admin.settings", icon: Settings },
] as const;

export function AdminSidebar() {
  const pathname = usePathname();
  const t = useT();

  return (
    <aside className="hidden w-56 shrink-0 border-e border-red-500/20 bg-black/40 p-4 md:block">
      <div className="mb-4 flex items-center justify-between gap-2">
        <p className="font-display text-xs font-bold uppercase tracking-[0.2em] text-red-400">
          {t("admin.brand")}
        </p>
        <LanguageSwitcher variant="admin" />
      </div>
      <nav className="space-y-1">
        {links.map((link) => {
          const active =
            link.href === "/admin"
              ? pathname === "/admin"
              : pathname.startsWith(link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition",
                active
                  ? "bg-red-500/15 text-red-300 shadow-[0_0_12px_rgba(239,68,68,0.25)]"
                  : "text-zinc-400 hover:bg-white/5 hover:text-white"
              )}
            >
              <link.icon className="h-4 w-4 shrink-0" />
              {t(link.labelKey)}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
