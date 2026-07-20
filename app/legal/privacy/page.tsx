import Link from "next/link";

export default function PrivacyPage() {
  return (
    <main className="mx-auto min-h-screen max-w-2xl px-6 py-12">
      <Link
        href="/"
        className="font-[family-name:var(--font-orbitron)] text-xl font-bold text-neon-purple"
      >
        TIPPER
      </Link>
      <h1 className="mt-8 text-3xl font-bold text-white">Privacy Policy</h1>
      <div className="mt-6 space-y-4 text-zinc-400">
        <p>
          Tipper encrypts sensitive fields such as national ID numbers and
          payout method details using AES-256-GCM before storing them in the
          database.
        </p>
        <p>
          We collect Google account email, name, and profile image for
          authentication. KYC documents are used solely for streamer
          verification and anti-fraud checks.
        </p>
        <p>
          Transaction records are retained for ledger, AML, and support
          purposes. Contact support to request account deletion where legally
          permitted.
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
