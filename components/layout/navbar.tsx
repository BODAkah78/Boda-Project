"use client";

import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { useT } from "@/components/i18n/locale-provider";
import { Avatar } from "@/components/ui/avatar";
import {
  DropdownItem,
  DropdownMenu,
  DropdownSeparator,
} from "@/components/ui/dropdown-menu";
import { NeonButton } from "@/components/ui/neon-button";
import { SearchBar } from "@/components/ui/search-bar";
import { cn } from "@/lib/utils";
import {
  Crown,
  LayoutDashboard,
  LogOut,
  Menu,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { signOut, useSession } from "next-auth/react";
import Link from "next/link";
import { useState } from "react";

export function Navbar() {
  const t = useT();
  const { data: session, status } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const user = session?.user;
  const authenticated =
    status === "authenticated" && Boolean(user?.id) && !user?.needsRegistration;

  return (
    <header className="sticky top-0 z-40 border-b border-neon/15 bg-dark-bg/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="shrink-0 font-display text-xl font-bold tracking-wider text-neon text-neon-glow sm:text-2xl"
        >
          TIPPER
        </Link>

        <div className="mx-auto hidden flex-1 justify-center md:flex">
          <SearchBar
            className="w-full"
            placeholder={t("nav.searchPlaceholder")}
          />
        </div>

        <nav className="ms-auto hidden items-center gap-2 md:flex">
          <LanguageSwitcher />
          <Link
            href="/streamers"
            className="rounded-lg px-3 py-2 text-sm text-zinc-300 transition hover:text-neon"
          >
            {t("nav.streamers")}
          </Link>
          <Link
            href="/leaderboard"
            className="rounded-lg px-3 py-2 text-sm text-zinc-300 transition hover:text-neon"
          >
            {t("nav.leaderboard")}
          </Link>

          {status === "loading" ? (
            <div className="h-9 w-9 animate-pulse rounded-full bg-zinc-800" />
          ) : authenticated ? (
            <DropdownMenu
              trigger={
                <button
                  type="button"
                  className="rounded-full ring-offset-2 ring-offset-dark-bg transition hover:ring-2 hover:ring-neon/50"
                  aria-label="User menu"
                >
                  <Avatar
                    src={user?.image}
                    name={user?.name}
                    size="sm"
                    ring
                  />
                </button>
              }
            >
              <div className="px-4 py-2">
                <p className="text-sm font-medium text-white">{user?.name}</p>
                <p className="text-xs text-neon">@{user?.tipperId}</p>
              </div>
              <DropdownSeparator />
              <DropdownItem href={`/${user?.tipperId}`}>
                {t("nav.profile")}
              </DropdownItem>
              <DropdownItem href="/dashboard">
                <LayoutDashboard className="h-4 w-4" />
                {t("nav.dashboard")}
              </DropdownItem>
              {user?.role === "STREAMER" ? (
                <DropdownItem href="/streamer">
                  {t("nav.streamerHub")}
                </DropdownItem>
              ) : null}
              {user?.role === "STREAMER" ? (
                <DropdownItem
                  href="/dashboard/billing"
                  className="text-neon hover:bg-neon/15 hover:text-neon"
                >
                  <Crown className="h-4 w-4 text-neon" />
                  {t("nav.upgradeTier")}
                </DropdownItem>
              ) : null}
              {user?.role === "SUPER_ADMIN" ? (
                <DropdownItem href="/admin">
                  {t("nav.adminPanel")}
                </DropdownItem>
              ) : null}
              <DropdownSeparator />
              <DropdownItem
                onClick={() => signOut({ callbackUrl: "/" })}
                className="text-red-300 hover:text-red-300"
              >
                <LogOut className="h-4 w-4" />
                {t("nav.logout")}
              </DropdownItem>
            </DropdownMenu>
          ) : (
            <Link href="/auth/signin">
              <NeonButton size="sm">{t("nav.signIn")}</NeonButton>
            </Link>
          )}
        </nav>

        <button
          type="button"
          className="ms-auto rounded-lg border border-neon/25 p-2 text-zinc-300 md:hidden"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <div
        className={cn(
          "border-t border-neon/10 bg-dark-bg md:hidden",
          mobileOpen ? "block" : "hidden"
        )}
      >
        <div className="space-y-3 px-4 py-4">
          <div className="flex justify-end">
            <LanguageSwitcher />
          </div>
          <SearchBar placeholder={t("nav.searchPlaceholder")} />
          <Link
            href="/streamers"
            className="flex items-center gap-2 py-2 text-sm text-zinc-300"
            onClick={() => setMobileOpen(false)}
          >
            <Users className="h-4 w-4 text-neon" />
            {t("nav.streamers")}
          </Link>
          <Link
            href="/leaderboard"
            className="flex items-center gap-2 py-2 text-sm text-zinc-300"
            onClick={() => setMobileOpen(false)}
          >
            <Trophy className="h-4 w-4 text-neon" />
            {t("nav.leaderboard")}
          </Link>
          {authenticated ? (
            <>
              <Link
                href="/dashboard"
                className="flex items-center gap-2 py-2 text-sm text-zinc-300"
                onClick={() => setMobileOpen(false)}
              >
                {t("nav.dashboard")}
              </Link>
              {user?.role === "STREAMER" ? (
                <Link
                  href="/dashboard/billing"
                  className="flex items-center gap-2 py-2 text-sm font-semibold text-neon"
                  onClick={() => setMobileOpen(false)}
                >
                  <Crown className="h-4 w-4" />
                  {t("nav.upgradeTier")}
                </Link>
              ) : null}
              <Link
                href={`/${user?.tipperId}`}
                className="flex items-center gap-2 py-2 text-sm text-zinc-300"
                onClick={() => setMobileOpen(false)}
              >
                {t("nav.profile")}
              </Link>
              <button
                type="button"
                className="flex w-full items-center gap-2 py-2 text-start text-sm text-red-300"
                onClick={() => signOut({ callbackUrl: "/" })}
              >
                {t("nav.logout")}
              </button>
            </>
          ) : (
            <Link href="/auth/signin" onClick={() => setMobileOpen(false)}>
              <NeonButton className="w-full">{t("nav.signIn")}</NeonButton>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
