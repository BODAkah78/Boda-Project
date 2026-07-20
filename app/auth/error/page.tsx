import Link from "next/link";

const ERROR_MESSAGES: Record<string, string> = {
  Configuration: "There is a problem with the server configuration.",
  AccessDenied: "Access denied. You may not have permission to sign in.",
  Verification: "The verification link is invalid or has expired.",
  EmailRequired: "A Google account with a verified email is required.",
  Default: "An authentication error occurred. Please try again.",
};

export default function AuthErrorPage({
  searchParams,
}: {
  searchParams: { error?: string };
}) {
  const code = searchParams.error ?? "Default";
  const message = ERROR_MESSAGES[code] ?? ERROR_MESSAGES.Default;

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-red-500/30 bg-neon-card p-8 text-center border-glow">
        <h1 className="font-[family-name:var(--font-orbitron)] text-2xl font-bold text-red-400">
          Authentication Error
        </h1>
        <p className="mt-4 text-zinc-400">{message}</p>
        <Link
          href="/auth/signin"
          className="mt-8 inline-block rounded-lg bg-neon-purple px-6 py-2.5 text-sm font-semibold text-white shadow-neon transition hover:bg-violet-500"
        >
          Back to Sign In
        </Link>
      </div>
    </main>
  );
}
