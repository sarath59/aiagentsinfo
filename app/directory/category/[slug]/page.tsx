import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { EmptyState } from "@/components/EmptyState";
import { ListingCard } from "@/components/ListingCard";
import {
  categoryPageTitle,
  categorySummaries,
  directoryCategories,
  getDirectoryListings,
} from "@/lib/directory";
import { BestOfLinks } from "@/components/BestOfLinks";
import { ListYourAgent } from "@/components/ListYourAgent";
import { buildCategoryHub } from "@/lib/category-hub";
import { comparisonsForCategory } from "@/lib/comparisons";
import {
  buildDirectoryBestPage,
  directoryBestSpecsForCategory,
} from "@/lib/directory-best";
import { defaultMetadata } from "@/lib/seo";
import { USE_CASE_HUBS, useCaseHubIsIndexable } from "@/lib/use-cases";

export async function generateStaticParams() {
  return directoryCategories.map((category) => ({ slug: category.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const category = directoryCategories.find((item) => item.slug === slug);
  if (!category) return {};
  const listings = (await getDirectoryListings()).filter((listing) => listing.category === slug);
  const hub = buildCategoryHub(slug, listings);
  return defaultMetadata(
    categoryPageTitle(slug),
    hub.rich ? hub.lead : categorySummaries[category.slug],
    `/directory/category/${slug}`,
    { index: listings.length > 0 },
  );
}

export default async function DirectoryCategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const category = directoryCategories.find((item) => item.slug === slug);
  if (!category) notFound();
  const all = await getDirectoryListings();
  const listings = all.filter((listing) => listing.category === slug);
  const hub = buildCategoryHub(slug, listings);
  const sourcedBest = comparisonsForCategory(slug);
  const directoryBest = directoryBestSpecsForCategory(slug)
    .map((spec) => buildDirectoryBestPage(spec, all))
    .filter((page): page is NonNullable<typeof page> => Boolean(page));
  const bestPages = [...sourcedBest, ...directoryBest];
  const relatedUseCases = USE_CASE_HUBS.filter(
    (hub) => hub.categories.includes(slug) && useCaseHubIsIndexable(hub, all),
  );

  return (
    <>
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Directory", path: "/directory" },
          { name: categoryPageTitle(slug), path: `/directory/category/${slug}` },
        ]}
      />
      <div className="mx-auto max-w-6xl px-4 pb-20 pt-12">
        <p className="kicker">Category</p>
        <h1 className="display mt-3 text-5xl">{categoryPageTitle(slug)}</h1>
        <p className="mt-4 max-w-2xl text-lg text-[var(--muted)]">{hub.lead}</p>

        {hub.rich ? (
          <>
            <section className="mt-10 max-w-2xl" aria-labelledby="how-to-choose-heading">
              <h2 id="how-to-choose-heading" className="font-semibold tracking-tight text-2xl">
                {hub.howToChooseHeading}
              </h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[var(--muted)]">
                {hub.howToChoose.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
            <section className="mt-8 max-w-2xl" aria-labelledby="mix-heading">
              <h2 id="mix-heading" className="font-semibold tracking-tight text-2xl">
                {hub.mixHeading}
              </h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[var(--muted)]">
                {hub.mixLines.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          </>
        ) : null}

        {slug === "video" ? (
          <p className="mt-4 max-w-2xl text-sm leading-relaxed">
            Building an agent that makes video? A listing here is a product page until the vendor publishes an
            API.{" "}
            <Link
              className="text-[var(--link)] underline"
              href="/research/ai-video-generators-agents-can-call-november-2026"
            >
              Which generators an agent can call in November 2026
            </Link>{" "}
            prices the ones with a public rate, including a 10-second clip.{" "}
            <Link className="text-[var(--link)] underline" href="/directory/freegenvideo">
              FreeGenVideo
            </Link>{" "}
            is a browser generator, not a tool call.
          </p>
        ) : null}

        {bestPages.length ? (
          <BestOfLinks
            pages={bestPages}
            intro="Sourced or directory comparison tables for this category."
          />
        ) : null}

        {hub.compareLinks.length ? (
          <section className="mt-8 max-w-2xl" aria-labelledby="compares-heading">
            <h2 id="compares-heading" className="font-semibold tracking-tight text-2xl">
              {hub.comparesHeading}
            </h2>
            <ul className="mt-3 grid gap-2 text-sm">
              {hub.compareLinks.map((link) => (
                <li key={link.href}>
                  <Link className="text-[var(--link)] underline" href={link.href}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {relatedUseCases.length ? (
          <section className="mt-8 max-w-2xl" aria-labelledby="use-case-heading">
            <h2 id="use-case-heading" className="font-semibold tracking-tight text-2xl">
              Related use cases
            </h2>
            <ul className="mt-3 grid gap-2 text-sm">
              {relatedUseCases.map((hubItem) => (
                <li key={hubItem.slug}>
                  <Link className="text-[var(--link)] underline" href={`/use-cases/${hubItem.slug}`}>
                    {hubItem.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {listings.length ? (
          <>
            <p className="mt-8 text-[var(--muted)]">
              {listings.length} listing{listings.length === 1 ? "" : "s"}
            </p>
            <div className="mt-8 grid gap-4 md:grid-cols-2">
              {listings.map((listing) => (
                <ListingCard key={listing.slug} listing={listing} logoLoading="lazy" />
              ))}
            </div>
          </>
        ) : (
          <div className="mt-8">
            <EmptyState
              title="Listings coming soon — submit a tool"
              body={`No ${category.title.toLowerCase()} are listed yet. A product is added only when its official site checks out.`}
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
