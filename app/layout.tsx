import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { Providers } from "@/components/providers";
import { SiteShell } from "@/components/layout/site-shell";
import { getRequestLocale } from "@/lib/i18n/get-locale";
import { localeDir } from "@/lib/i18n/config";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Tipper – Egyptian Livestreamer Donations",
    template: "%s · Tipper",
  },
  description:
    "Tipper is the Egyptian livestreamer donation platform. Support creators with secure tips in EGP.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = getRequestLocale();
  const dir = localeDir(locale);

  return (
    <html
      lang={locale}
      dir={dir}
      className={`${inter.variable} ${spaceGrotesk.variable}`}
    >
      <body className="min-h-screen bg-dark-bg font-sans text-white antialiased">
        <Providers locale={locale}>
          <SiteShell>{children}</SiteShell>
        </Providers>
      </body>
    </html>
  );
}
