import { auth, signOut } from "@/auth";
import Link from "next/link";

export default async function BannedPage() {
  const session = await auth();
  const banReason = session?.user?.isBanned
    ? "Your Tipper account has been suspended."
    : "This account is restricted.";

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-red-500/40 bg-neon-card p-8 text-center">
        <h1 className="font-[family-name:var(--font-orbitron)] text-3xl font-bold text-red-400">
          Account Banned
        </h1>
        <p className="mt-4 text-zinc-400">{banReason}</p>
        <p className="mt-2 text-sm text-zinc-500">
          If you believe this is a mistake, contact Tipper support.
        </p>

        <div className="mt-8 flex flex-col gap-3">
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/" });
            }}
          >
            <button
              type="submit"
              className="w-full rounded-lg border border-neon-border px-4 py-2.5 text-sm text-zinc-300 transition hover:border-neon-purple hover:text-neon-purple"
            >
              Sign out
            </button>
          </form>
          <Link
            href="/"
            className="text-sm text-neon-purple underline-offset-2 hover:underline"
          >
            Return home
          </Link>
        </div>
      </div>
    </main>
  );
}
