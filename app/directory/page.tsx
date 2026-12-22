import Link from "next/link";
import { Fragment, Suspense } from "react";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { EmptyState } from "@/components/EmptyState";
import { EntityStatement } from "@/components/EntityStatement";
import { BestOfLinks } from "@/components/BestOfLinks";
import { ListingCard } from "@/components/ListingCard";
import { ListYourAgent } from "@/components/ListYourAgent";
import { SubmitToolButton } from "@/components/SubmitToolButton";
import { ToolHub } from "@/components/ToolHub";
import { UpdatedLine } from "@/components/UpdatedLine";
import { DirectoryFilters, DirectoryFiltersView, type DirectoryFilterOptions } from "@/components/DirectoryFilters";
import {
  allTags,
  allUseCases,
  directoryCategories,
  getDirectoryListings,
  pricingModels,
} from "@/lib/directory";
import { priorityDirectoryListings } from "@/lib/related-listings";
import { defaultMetadata } from "@/lib/seo";
import { audiences } from "@/lib/site";
import { USE_CASE_HUBS, useCaseHubIsIndexable } from "@/lib/use-cases";

export const revalidate = 3600;

/** The rest of the directory is reached through category hubs and the on-demand filter index. */
const FIRST_PAGE_SIZE = 48;

export async function generateMetadata() {
  const listings = await getDirectoryListings();
  return defaultMetadata(
    `AI agent directory: ${listings.length} tools`,
    `AI agent directory of ${listings.length} tools, apps, SaaS products, and agents. Each listing names a real product and its official site. No ratings.`,
    "/directory",
    { canonicalPath: "/directory", absoluteTitle: true },
  );
}

export default async function DirectoryPage() {
  const listings = await getDirectoryListings();
  const updated = listings.reduce((latest, listing) => (listing.lastVerified > latest ? listing.lastVerified : latest), "");
  const filterOptions: DirectoryFilterOptions = {
    categories: directoryCategories.map(({ slug, title }) => ({ slug, title })),
    pricing: pricingModels.map(({ slug, title }) => ({ slug, title })),
    useCases: allUseCases(listings),
    audiences: audiences.map(({ slug, title }) => ({ slug, title })),
    tags: allTags(listings),
  };
  const useCaseHubs = USE_CASE_HUBS.filter((hub) => useCaseHubIsIndexable(hub, listings));
  const priority = priorityDirectoryListings(listings, 8);
  const firstPage = listings.slice(0, FIRST_PAGE_SIZE);
  const bannerAt = submitBannerAt(firstPage.length);

  return (
    <>
      <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Directory", path: "/directory" }]} />
      <header className="mx-auto max-w-6xl px-4 pb-6 pt-10">
        <p className="kicker kicker-lead">AI directory</p>
        <h1 className="display mt-3 text-4xl sm:text-5xl">What is in the AI agent directory?</h1>
        {updated ? <UpdatedLine date={updated} /> : null}
        <p className="mt-3 max-w-2xl text-lg leading-relaxed">
          {listings.length} listings, each with an official site. No ratings and no invented rankings.
        </p>
        <EntityStatement embedded />
        <div className="mt-4 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <p className="max-w-2xl text-lg leading-relaxed text-[var(--muted)]">
            Real products with a working official site. No ratings, user counts, or invented rankings. Editorial
            listings are written by this desk. Community submitted listings are the maker&apos;s text.{" "}
            <Link href="/editorial-policy#directory">How submissions are published and indexed</Link>.
            Named deployments, with the action and the source, are in{" "}
            <Link href="/blog/agentic-ai-examples">Agentic AI examples</Link>.
          </p>
          <SubmitToolButton />
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-4 pb-20">
        <BestOfLinks intro="Directory listings that appear in a sourced comparison keep the same product name and official site." />
        <ToolHub />

        <div className="flex flex-wrap gap-2">
          <Link href="/directory/new" className="chip">
            New this week
          </Link>
          <Link href="/directory/trending" className="chip">
            Trending
          </Link>
          <Link href="/directory/editors-picks" className="chip">
            Editor&apos;s picks
          </Link>
          <Link href="/directory/stats" className="chip">
            Stats
          </Link>
          <Link href="/use-cases" className="chip">
            Use cases
          </Link>
        </div>

        <section className="mt-8" aria-labelledby="directory-categories-heading">
          <h2 id="directory-categories-heading" className="font-semibold tracking-tight text-2xl">
            Categories
          </h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Crawlable category hubs — not the filter dropdown above.
          </p>
          <ul className="mt-3 flex flex-wrap gap-2 text-sm">
            {directoryCategories
              .filter((category) => listings.some((listing) => listing.category === category.slug))
              .map((category) => (
                <li key={category.slug}>
                  <Link
                    className="chip text-[var(--link)]"
                    href={`/directory/category/${category.slug}`}
                  >
                    {category.title}
                  </Link>
                </li>
              ))}
          </ul>
        </section>

        {useCaseHubs.length ? (
          <section className="mt-8" aria-labelledby="directory-use-cases-heading">
            <h2 id="directory-use-cases-heading" className="font-semibold tracking-tight text-2xl">
              Browse by job
            </h2>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Use-case hubs that already have enough substantial listings to be worth crawling.
            </p>
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm">
              {useCaseHubs.map((hub) => (
                <li key={hub.slug}>
                  <Link className="text-[var(--link)] underline" href={`/use-cases/${hub.slug}`}>
                    {hub.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        {priority.length ? (
          <section className="mt-8" aria-labelledby="directory-priority-heading">
            <h2 id="directory-priority-heading" className="font-semibold tracking-tight text-2xl">
              Start with these listings
            </h2>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Editor picks, trending, and desk listings — stronger crawl targets than thin community rows.
            </p>
            <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
              {priority.map((listing) => (
                <li key={listing.slug}>
                  <Link className="text-[var(--link)] underline" href={`/directory/${listing.slug}`}>
                    {listing.name}
                  </Link>
                  <span className="text-[var(--muted)]"> — {listing.summary}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <Suspense fallback={<DirectoryFiltersView options={filterOptions} total={listings.length} params={null} />}>
          <DirectoryFilters options={filterOptions} total={listings.length} />
        </Suspense>
        {firstPage.length ? (
          <div id="directory-grid" className="mt-4 grid gap-4 md:grid-cols-2">
            {firstPage.map((listing, index) => (
              <Fragment key={listing.slug}>
                {index === bannerAt ? <SubmitBanner /> : null}
                <ListingCard listing={listing} logoLoading={index < 2 ? "eager" : "lazy"} />
              </Fragment>
            ))}
            {bannerAt >= firstPage.length ? <SubmitBanner /> : null}
          </div>
        ) : (
          <div className="mt-4">
            <EmptyState
              title="Listings coming soon — submit a tool"
              body="The directory will list real products with a working official site. Submit one if you want it considered."
              href="/submit"
              cta="Submit a tool"
            />
          </div>
        )}
        <ListYourAgent />
      </div>
    </>
  );
}

function submitBannerAt(count: number) {
  if (count < 2) return count;
  return Math.floor(count / 2);
}

function SubmitBanner() {
  return (
    <aside className="glass flex flex-col items-start justify-between gap-4 rounded-3xl p-6 sm:flex-row sm:items-center md:col-span-2">
      <p className="max-w-xl text-sm leading-relaxed text-[var(--muted)]">
        Built a product that belongs in this list? Send it from the form. No account and no payment.
      </p>
      <SubmitToolButton />
    </aside>
  );
}
