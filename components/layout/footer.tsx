import Link from "next/link";

const links = [
  { href: "/legal/terms", label: "Terms" },
  { href: "/legal/privacy", label: "Privacy" },
  { href: "/contact", label: "Contact" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/streamers", label: "Streamers" },
];

export function Footer() {
  return (
    <footer className="mt-auto border-t border-neon/15 bg-black/40">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="font-display text-lg font-bold tracking-wider text-neon text-neon-glow">
            TIPPER
          </p>
          <p className="mt-1 text-sm text-zinc-500">
            Egyptian livestreamer donations — tip & cheer in EGP.
          </p>
        </div>
        <nav className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-zinc-400">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="transition hover:text-neon"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="border-t border-neon/10 py-4 text-center text-xs text-zinc-600">
        © {new Date().getFullYear()} Tipper. Built for Egyptian creators.
      </div>
    </footer>
  );
}
