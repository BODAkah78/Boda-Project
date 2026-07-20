import { StreamersPageClient } from "@/app/streamers/streamers-page-client";
import { searchStreamers } from "@/lib/streamers";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Explore Streamers",
};

export default async function StreamersPage({
  searchParams,
}: {
  searchParams: { q?: string };
}) {
  const q = searchParams.q ?? "";
  const initial = await searchStreamers(q, 24);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold text-white">
          Explore Streamers
        </h1>
        <p className="mt-2 text-zinc-400">
          Search by name, Tipper ID, or bio — tip your favorites in EGP.
        </p>
      </div>
      <StreamersPageClient initialQuery={q} initialStreamers={initial} />
    </div>
  );
}
