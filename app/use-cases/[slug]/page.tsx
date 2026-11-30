import Link from "next/link";
import { notFound } from "next/navigation";
import { BestOfLinks } from "@/components/BestOfLinks";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ListingCard } from "@/components/ListingCard";
import { ListYourAgent } from "@/components/ListYourAgent";
import { getDirectoryListings } from "@/lib/directory";
import { defaultMetadata } from "@/lib/seo";
import {
  bestPagesForUseCase,
  listingsForUseCase,
  USE_CASE_HUBS,
  useCaseHub,
  useCaseHubIsIndexable,
} from "@/lib/use-cases";

export async function generateStaticParams() {
  const listings = await getDirectoryListings();
  return USE_CASE_HUBS.filter((hub) => useCaseHubIsIndexable(hub, listings)).map((hub) => ({
    slug: hub.slug,
  }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const hub = useCaseHub(slug);
  if (!hub) return {};
  const listings = await getDirectoryListings();
  const indexable = useCaseHubIsIndexable(hub, listings);
  return defaultMetadata(hub.title, hub.summary, `/use-cases/${slug}`, { index: indexable });
}

export default async function UseCaseHubPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const hub = useCaseHub(slug);
  if (!hub) notFound();
  const all = await getDirectoryListings();
  if (!useCaseHubIsIndexable(hub, all)) notFound();
  const listings = listingsForUseCase(hub, all);
  const bestPages = bestPagesForUseCase(hub, all);

  return (
    <>
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Use cases", path: "/use-cases" },
          { name: hub.title, path: `/use-cases/${slug}` },
        ]}
      />
      <div className="mx-auto max-w-6xl px-4 pb-20 pt-12">
        <p className="kicker">Use case</p>
        <h1 className="display mt-3 text-5xl">{hub.heading}</h1>
        <p className="mt-4 max-w-2xl text-lg text-[var(--muted)]">{hub.summary}</p>
        <div className="mt-6 max-w-2xl space-y-3 text-sm leading-relaxed text-[var(--muted)]">
          {hub.lead.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>

        {hub.relatedPaths.length ? (
          <section className="mt-10 max-w-2xl">
            <h2 className="font-semibold tracking-tight text-2xl">Related reading</h2>
            <ul className="mt-3 grid gap-2 text-sm">
              {hub.relatedPaths.map((item) => (
                <li key={item.href}>
                  <Link className="text-[var(--link)] underline" href={item.href}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {bestPages.length ? (
          <BestOfLinks pages={bestPages} intro="Comparison tables that match this job cluster." />
        ) : null}

        <section className="mt-10">
          <h2 className="font-semibold tracking-tight text-2xl">Listings for this job</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            {listings.length} substantial directory listing{listings.length === 1 ? "" : "s"} matched by use
            case or category. Not a ranking.
          </p>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {listings.map((listing) => (
              <ListingCard key={listing.slug} listing={listing} logoLoading="lazy" />
            ))}
          </div>
        </section>
        <ListYourAgent />
      </div>
    </>
  );
}
