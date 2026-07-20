import { StreamerCard } from "@/components/streamers/streamer-card";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NeonButton } from "@/components/ui/neon-button";
import { auth } from "@/auth";
import { getFeaturedStreamers } from "@/lib/streamers";
import { Shield, Sparkles, Volume2, Wallet } from "lucide-react";
import Link from "next/link";

export const revalidate = 60;

const whyCards = [
  {
    title: "Low Fees",
    description: "As low as 3% platform commission on Silver & Gold tiers.",
    icon: Wallet,
  },
  {
    title: "Egyptian Payments",
    description: "PayMob, Fawry, InstaPay, and Vodafone Cash ready.",
    icon: Sparkles,
  },
  {
    title: "Real-time TTS",
    description: "Tip alerts and text-to-speech overlays for live streams.",
    icon: Volume2,
  },
  {
    title: "Secure",
    description: "Encrypted KYC, AML checks, and anti-whale protection.",
    icon: Shield,
  },
];

export default async function HomePage() {
  const [session, featured] = await Promise.all([
    auth(),
    getFeaturedStreamers(6),
  ]);

  const role = session?.user?.role;
  const canBecomeStreamer =
    Boolean(session?.user?.id) &&
    !session?.user?.needsRegistration &&
    role === "USER";

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden px-4 pb-20 pt-16 sm:px-6 sm:pt-24">
        <div className="pointer-events-none absolute inset-0 bg-grid-neon bg-grid opacity-60" />
        <div className="relative mx-auto max-w-4xl text-center">
          <p className="mb-4 font-display text-sm font-semibold uppercase tracking-[0.3em] text-neon">
            Tipper Egypt
          </p>
          <h1 className="font-display text-4xl font-bold leading-tight tracking-tight text-white animate-pulse-glow sm:text-6xl">
            Support Your Favorite{" "}
            <span className="text-neon text-neon-glow">Streamers</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg text-zinc-400">
            The Egyptian way to tip & cheer
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Link href="/streamers">
              <NeonButton size="lg">Explore Streamers</NeonButton>
            </Link>
            {canBecomeStreamer ? (
              <Link href="/onboarding/streamer">
                <NeonButton size="lg" variant="outline">
                  Become a Streamer
                </NeonButton>
              </Link>
            ) : (
              <Link href={session?.user?.id ? "/dashboard" : "/auth/signin"}>
                <NeonButton size="lg" variant="outline">
                  {session?.user?.id ? "Go to Dashboard" : "Get Started"}
                </NeonButton>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Featured */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
              Featured Streamers
            </h2>
            <p className="mt-1 text-zinc-400">
              Top creators ready for tips in EGP
            </p>
          </div>
          <Link href="/streamers" className="text-sm text-neon hover:underline">
            View all →
          </Link>
        </div>
        {featured.length === 0 ? (
          <Card className="py-12 text-center text-zinc-400">
            No streamers yet. Be the first to join Tipper.
          </Card>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((streamer) => (
              <StreamerCard key={streamer.id} streamer={streamer} />
            ))}
          </div>
        )}
      </section>

      {/* Why Tipper */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="mb-2 text-center font-display text-2xl font-bold sm:text-3xl">
          Why Tipper?
        </h2>
        <p className="mx-auto mb-10 max-w-lg text-center text-zinc-400">
          Built for Egyptian livestream culture — fast tips, fair fees, neon vibes.
        </p>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {whyCards.map((card) => (
            <Card key={card.title} glow className="glass">
              <CardHeader>
                <card.icon className="mb-3 h-8 w-8 text-neon" />
                <CardTitle>{card.title}</CardTitle>
                <CardDescription>{card.description}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
