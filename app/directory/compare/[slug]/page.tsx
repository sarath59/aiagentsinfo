import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { getDirectoryListings } from "@/lib/directory";
import {
  buildComparePage,
  compareStaticParams,
  LISTING_COMPARE_PEER_LIMIT,
  resolveComparePair,
} from "@/lib/listing-compare";
import { communityListingIsIndexable } from "@/lib/indexing";
import { listingIsSubstantial } from "@/lib/listing-scan";
import { JsonLd, defaultMetadata, faqPageJsonLd, webPageJsonLd, breadcrumbJsonLd } from "@/lib/seo";

export async function generateStaticParams() {
  const listings = await getDirectoryListings();
  const pool = listings.filter((item) => listingIsSubstantial(item));
  return compareStaticParams(pool, LISTING_COMPARE_PEER_LIMIT);
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const listings = await getDirectoryListings();
  const pair = resolveComparePair(slug, listings);
  if (!pair) return {};
  const page = buildComparePage(pair.left, pair.right, listings);
  const indexable =
    communityListingIsIndexable(pair.left) &&
    communityListingIsIndexable(pair.right) &&
    listingIsSubstantial(pair.left) &&
    listingIsSubstantial(pair.right);
  return defaultMetadata(page.title, page.summary, `/directory/compare/${slug}`, {
    index: indexable,
  });
}

export default async function DirectoryComparePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const listings = await getDirectoryListings();
  const pair = resolveComparePair(slug, listings);
  if (!pair) notFound();
  const indexable =
    communityListingIsIndexable(pair.left) &&
    communityListingIsIndexable(pair.right) &&
    listingIsSubstantial(pair.left) &&
    listingIsSubstantial(pair.right);
  const page = buildComparePage(pair.left, pair.right, listings);
  const path = `/directory/compare/${slug}`;

  return (
    <>
      <JsonLd
        data={[
          webPageJsonLd({
            title: page.title,
            description: page.summary,
            path,
            dateModified: [pair.left.lastVerified, pair.right.lastVerified].sort().at(-1),
          }),
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Directory", path: "/directory" },
            { name: page.h1, path },
          ]),
          ...(indexable ? [faqPageJsonLd(page.faqs)] : []),
        ]}
      />
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Directory", path: "/directory" },
          { name: page.h1, path },
        ]}
      />
      <article className="mx-auto max-w-3xl px-4 pb-20 pt-10">
        {!indexable ? (
          <p className="text-sm text-[var(--muted)]">
            One or both listings are not indexable yet. This comparison stays out of search until both
            pages qualify.
          </p>
        ) : null}
        <p className="kicker">Comparison</p>
        <h1 className="display mt-3 text-4xl sm:text-5xl">{page.h1}</h1>
        <p className="mt-4 text-lg leading-relaxed text-[var(--muted)]">{page.lede}</p>
        {page.sections.length > 1 ? (
          <nav className="mt-6 flex flex-wrap gap-x-4 gap-y-2 text-sm" aria-label="On this page">
            {page.sections.map((item) => (
              <a key={item.id} className="text-[var(--link)] underline" href={`#${item.id}`}>
                {item.label}
              </a>
            ))}
          </nav>
        ) : null}
        <div className="mt-6 flex flex-wrap gap-3 text-sm">
          <Link className="btn-ghost focus-ring px-4 py-2" href={`/directory/${pair.left.slug}`}>
            {pair.left.name} listing
          </Link>
          <Link className="btn-ghost focus-ring px-4 py-2" href={`/directory/${pair.right.slug}`}>
            {pair.right.name} listing
          </Link>
        </div>

        <section className="mt-10" id="why" aria-labelledby="why-heading">
          <h2 id="why-heading" className="font-semibold tracking-tight text-2xl">
            {page.whyHeading}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">{page.whyCompared}</p>
        </section>

        <section className="mt-10" id="overview" aria-labelledby="overview-heading">
          <h2 id="overview-heading" className="font-semibold tracking-tight text-2xl">
            {page.overviewHeading}
          </h2>
          <div className="mt-4 grid gap-6">
            {page.overviews.map((item) => (
              <div key={item.slug}>
                <h3 className="text-xl font-semibold tracking-tight">
                  <Link className="text-[var(--link)] underline" href={`/directory/${item.slug}`}>
                    What is {item.name}?
                  </Link>
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{item.definition}</p>
                <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{item.pricingLead}</p>
              </div>
            ))}
          </div>
        </section>

        {page.differences.length ? (
          <section className="mt-10" id="differences" aria-labelledby="differences-heading">
            <h2 id="differences-heading" className="font-semibold tracking-tight text-2xl">
              {page.differencesHeading}
            </h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[var(--muted)]">
              {page.differences.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className="mt-10" id="table" aria-labelledby="compare-table-heading">
          <h2 id="compare-table-heading" className="font-semibold tracking-tight text-2xl">
            {page.tableHeading}
          </h2>
          <div className="mt-4 overflow-x-auto rounded-2xl border border-[var(--stroke)]">
            <table className="w-full min-w-[36rem] text-left text-sm">
              <thead className="bg-[var(--surface)]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Fact</th>
                  <th className="px-4 py-3 font-semibold">{pair.left.name}</th>
                  <th className="px-4 py-3 font-semibold">{pair.right.name}</th>
                </tr>
              </thead>
              <tbody>
                {page.rows.map((row) => (
                  <tr key={row.term} className="border-t border-[var(--stroke)] align-top">
                    <th className="px-4 py-3 font-medium">{row.term}</th>
                    <td className="px-4 py-3 text-[var(--muted)]">{row.left}</td>
                    <td className="px-4 py-3 text-[var(--muted)]">{row.right}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-10" id="choose" aria-labelledby="choose-heading">
          <h2 id="choose-heading" className="font-semibold tracking-tight text-2xl">
            {page.chooseHeading}
          </h2>
          <div className="mt-4 grid gap-4 text-sm leading-relaxed text-[var(--muted)]">
            <p>{page.chooseLeft}</p>
            <p>{page.chooseRight}</p>
          </div>
        </section>

        {page.featuresHeading ? (
          <section className="mt-10" id="features" aria-labelledby="features-heading">
            <h2 id="features-heading" className="font-semibold tracking-tight text-2xl">
              {page.featuresHeading}
            </h2>
            <div className="mt-4 grid gap-6 sm:grid-cols-2">
              <div>
                <h3 className="font-semibold tracking-tight">{pair.left.name}</h3>
                {page.featuresLeft.length ? (
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[var(--muted)]">
                    {page.featuresLeft.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-sm text-[var(--muted)]">No sample features listed.</p>
                )}
              </div>
              <div>
                <h3 className="font-semibold tracking-tight">{pair.right.name}</h3>
                {page.featuresRight.length ? (
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[var(--muted)]">
                    {page.featuresRight.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-sm text-[var(--muted)]">No sample features listed.</p>
                )}
              </div>
            </div>
          </section>
        ) : null}

        <section className="mt-10" id="faq">
          <h2 className="font-semibold tracking-tight text-2xl">{page.faqHeading}</h2>
          <div className="mt-4 grid gap-6">
            {page.faqs.map((item) => (
              <div key={item.question}>
                <h3 className="text-xl font-semibold tracking-tight">{item.question}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{item.answer}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-10">
          <h2 className="font-semibold tracking-tight text-2xl">{page.footerHeading}</h2>
          <ul className="mt-4 grid gap-3 text-sm">
            <li>
              <Link className="text-[var(--link)] underline" href={`/directory/${pair.left.slug}`}>
                What is {pair.left.name}? Pricing, FAQ, alternatives
              </Link>
            </li>
            <li>
              <Link className="text-[var(--link)] underline" href={`/directory/${pair.right.slug}`}>
                What is {pair.right.name}? Pricing, FAQ, alternatives
              </Link>
            </li>
          </ul>
          {page.hubLinks.length ? (
            <>
              <h3 className="mt-6 font-semibold tracking-tight text-xl">Related hubs</h3>
              <ul className="mt-3 grid gap-2 text-sm">
                {page.hubLinks.map((link) => (
                  <li key={link.href}>
                    <Link className="text-[var(--link)] underline" href={link.href}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </section>
      </article>
    </>
  );
}
