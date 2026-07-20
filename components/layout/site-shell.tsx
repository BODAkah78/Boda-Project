"use client";

import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { usePathname } from "next/navigation";
import { ReactNode } from "react";

export function SiteShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isOverlay = pathname?.startsWith("/overlay");

  if (isOverlay) {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen flex-col bg-dark-bg text-white">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
