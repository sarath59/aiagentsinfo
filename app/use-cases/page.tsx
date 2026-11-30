import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { getDirectoryListings } from "@/lib/directory";
import { defaultMetadata } from "@/lib/seo";
import { USE_CASE_HUBS, useCaseHubIsIndexable, listingsForUseCase } from "@/lib/use-cases";

export const metadata = defaultMetadata(
  "AI agent use cases",
  "Job-shaped hubs that cluster directory listings and comparison tables for coding, video, voice, shopping, and marketing.",
  "/use-cases",
);

export default async function UseCasesIndexPage() {
  const listings = await getDirectoryListings();
  const hubs = USE_CASE_HUBS.filter((hub) => useCaseHubIsIndexable(hub, listings));

  return (
    <>
      <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Use cases", path: "/use-cases" }]} />
      <div className="mx-auto max-w-6xl px-4 pb-20 pt-12">
        <p className="kicker">Use cases</p>
        <h1 className="display mt-3 text-5xl">AI agent use cases</h1>
        <p className="mt-4 max-w-2xl text-lg text-[var(--muted)]">
          Job-shaped hubs built only where the directory already has enough substantial listings plus related
          comparisons. Not every tag gets a page.
        </p>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2">
          {hubs.map((hub) => {
            const count = listingsForUseCase(hub, listings).length;
            return (
              <li key={hub.slug} className="rounded-3xl border border-[var(--stroke)] bg-white p-6">
                <Link className="font-semibold tracking-tight text-2xl text-[var(--link)]" href={`/use-cases/${hub.slug}`}>
                  {hub.title}
                </Link>
                <p className="mt-2 text-sm text-[var(--muted)]">{hub.summary}</p>
                <p className="mt-3 text-sm text-[var(--muted)]">{count} listings on file</p>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
