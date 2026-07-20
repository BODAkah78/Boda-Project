import Link from "next/link";

export default function TermsPage() {
  return (
    <main className="mx-auto min-h-screen max-w-2xl px-6 py-12">
      <Link
        href="/"
        className="font-[family-name:var(--font-orbitron)] text-xl font-bold text-neon-purple"
      >
        TIPPER
      </Link>
      <h1 className="mt-8 text-3xl font-bold text-white">Terms of Service</h1>
      <div className="mt-6 space-y-4 text-zinc-400">
        <p>
          By creating a Tipper account you agree to use the platform lawfully,
          respect Egyptian payment regulations, and accept platform commission
          rates based on streamer tier.
        </p>
        <p>
          Tipper may suspend accounts engaged in fraud, money laundering, or
          abuse of the donation system. Large donations may require donor
          identity verification.
        </p>
        <p>
          Streamer payouts run six days per week and are not processed on
          Fridays. Individual and daily payout requests are capped at 5,000 EGP.
          The minimum donation amount is 50 EGP.
        </p>
      </div>
      <Link
        href="/auth/signin"
        className="mt-8 inline-block text-neon-purple hover:underline"
      >
        ← Back to sign in
      </Link>
    </main>
  );
}
