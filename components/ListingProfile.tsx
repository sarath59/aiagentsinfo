import Link from "next/link";
import { FeaturedSnippet } from "@/components/FeaturedSnippet";
import { ListingBadge } from "@/components/ListingBadge";
import { ListingChecklist } from "@/components/ListingChecklist";
import { ListingRank } from "@/components/ListingRank";
import { UpdatedLine } from "@/components/UpdatedLine";
import { CompanyLogo } from "@/components/CompanyLogo";
import { InlineCompanyText } from "@/components/CompanyMarks";
import { ListingRow, ListingStatus } from "@/components/ListingCard";
import { MarkdownBody } from "@/components/MarkdownBody";
import { companyForName } from "@/lib/companies";
import {
  categoryTitle,
  listingSocialLinks,
  pricingTitle,
  type DirectoryListing,
} from "@/lib/directory";
import { listingChecklist } from "@/lib/listing-checklist";
import { listingRankView } from "@/lib/listing-rank";
import { listingReading } from "@/lib/listing-reading";
import { buildListingTemplate, withTemplateNav } from "@/lib/listing-template";
import { listingSupplement } from "@/lib/listing-supplements";
import { websiteDomain } from "@/lib/submissions";
import { useCaseHubsForListing } from "@/lib/use-cases";
import { formatDate } from "@/lib/utils";

/** Universal tool listing template — every current and future directory tool page. */
export async function ListingProfile({
  listing,
  listings,
}: {
  listing: DirectoryListing;
  listings: DirectoryListing[];
}) {
  const brand = companyForName(listing.name);
  const reading = await listingReading(listing);
  const checklist = listingChecklist(listing);
  const rank = listingRankView(listing, listings);
  const useCaseHubs = useCaseHubsForListing(listing, listings);
  const supplement = listingSupplement(listing.slug);
  const socials = listingSocialLinks(listing);
  const relatedTools = (supplement?.relatedSlugs ?? []).flatMap((slug) => {
    const item = listings.find((entry) => entry.slug === slug);
    return item ? [item] : [];
  });

  let template = buildListingTemplate(listing, listings);
  template = withTemplateNav(template, {
    hasResearch: reading.length > 0,
    hasSocial: socials.length > 0,
    hasRelated: relatedTools.length > 0,
  });

  const verifiedOn = supplement?.checkedOn ?? listing.lastVerified;
  const submittedLabel = formatDate(listing.lastVerified);
  const checked = formatDate(verifiedOn);
  const domain = websiteDomain(listing.website);
  const cta =
    listing.name.length > 48 ? "Visit website" : `Visit ${listing.name}`;
  const hasPricingBlock = Boolean(
    listing.pricingSummary.trim() || listing.pricing.length || listing.startingPrice,
  );

  return (
    <article className="mx-auto max-w-3xl px-4 pb-20 pt-10">
      {listing.sponsored ? <p className="kicker text-[var(--gold)]">Sponsored listing</p> : null}
      {listing.communitySubmitted ? (
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--muted)]">
          <span className="mr-2 inline-flex align-middle">
            <ListingStatus listing={listing} />
          </span>
          {supplement ? (
            supplement.introNote
          ) : (
            <>The description is the maker&apos;s text. This desk has not written an independent review.</>
          )}{" "}
          <Link href="/editorial-policy#directory">How listings are published</Link>.
        </p>
      ) : null}

      <header id="overview" className="listing-section mt-4">
        <div className="flex items-start gap-4">
          <CompanyLogo
            name={listing.name}
            src={listing.logo || undefined}
            tile={brand?.tile}
            size="lg"
            loading="eager"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="kicker">
                {categoryTitle(listing.category)}
                {listing.vendor ? (
                  <>
                    {" "}
                    · <InlineCompanyText text={listing.vendor} />
                  </>
                ) : null}
              </p>
              {listing.communitySubmitted ? null : <ListingStatus listing={listing} />}
            </div>
            <h1 className="display mt-3 text-4xl sm:text-5xl">{listing.name}</h1>
          </div>
        </div>
        <p className="mt-4 text-lg leading-relaxed text-[var(--muted)]">
          <InlineCompanyText text={template.definition} />
        </p>
        {listing.summary.trim() &&
        listing.summary.replace(/\s+/g, " ").trim() !== template.definition.replace(/\s+/g, " ").trim() ? (
          <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
            <InlineCompanyText text={listing.summary} />
          </p>
        ) : null}
        <p className="mt-4 text-sm text-[var(--muted)]">
          {listing.communitySubmitted ? (
            <>
              Submitted: <time dateTime={listing.lastVerified}>{submittedLabel}</time>
              {" · "}
            </>
          ) : null}
          Last verified: <time dateTime={verifiedOn}>{checked}</time>
        </p>
        <UpdatedLine date={verifiedOn} />
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <a className="btn-primary focus-ring px-4 py-2 text-sm" href={listing.website} rel="noreferrer">
            {cta}
          </a>
          {domain ? <span className="text-sm text-[var(--muted)]">{domain}</span> : null}
          <Link className="btn-ghost focus-ring px-4 py-2 text-sm" href={`/directory/category/${listing.category}`}>
            {categoryTitle(listing.category)}
          </Link>
        </div>
        {useCaseHubs.length ? (
          <p className="mt-3 text-sm text-[var(--muted)]">
            Use cases:{" "}
            {useCaseHubs.map((hub, index) => (
              <span key={hub.slug}>
                {index > 0 ? ", " : null}
                <Link className="text-[var(--link)] underline" href={`/use-cases/${hub.slug}`}>
                  {hub.title}
                </Link>
              </span>
            ))}
          </p>
        ) : null}
        <p className="mt-4 text-sm">
          <Link
            href={`/submit?claim=${listing.slug}`}
            className="text-[var(--link)] underline"
            rel="nofollow"
          >
            Is this your tool? Claim / update this listing
          </Link>
        </p>
        <ListingBadge slug={listing.slug} name={listing.name} />
        <ListingChecklist items={checklist} slug={listing.slug} />
        <FeaturedSnippet path={`/directory/${listing.slug}`} />
      </header>

      {template.jumpSections.length ? (
        <nav className="listing-jump" aria-label="On this page">
          {template.jumpSections.map((section) => (
            <a key={section.id} className="focus-ring" href={`#${section.id}`}>
              {section.label}
            </a>
          ))}
        </nav>
      ) : null}

      <section id="what-is" className="listing-section mt-10">
        <h2 className="font-semibold tracking-tight text-2xl">{template.definitionHeading}</h2>
        <p className="mt-3 text-[var(--muted)] leading-relaxed">
          <InlineCompanyText text={template.definition} />
        </p>
        {template.compareLead ? (
          <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">{template.compareLead}</p>
        ) : null}
        {template.compareLinks.length ? (
          <ul className="mt-3 grid gap-2 text-sm">
            {template.compareLinks.map((link) => (
              <li key={link.href}>
                <Link className="text-[var(--link)] underline" href={link.href}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
        {template.docsUrl ? (
          <p className="mt-3 text-sm">
            Docs:{" "}
            <a className="text-[var(--link)] underline" href={template.docsUrl} rel="noreferrer">
              {template.docsUrl}
            </a>
          </p>
        ) : null}
      </section>

      {template.facts.length ? (
        <section id="quick-facts" className="quick-facts listing-section mt-10" aria-labelledby="quick-facts-heading">
          <h2 id="quick-facts-heading" className="font-semibold tracking-tight text-2xl">
            {template.factsHeading}
          </h2>
          <dl className="mt-4">
            {template.facts.map((fact) => (
              <div key={fact.term}>
                <dt>{fact.term}</dt>
                <dd>{fact.detail}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}

      <section id="best-for" className="listing-section mt-10">
        <h2 className="font-semibold tracking-tight text-2xl">{template.bestForHeading}</h2>
        <div className="listing-fit mt-4">
          <div>
            <p className="kicker">Best fit</p>
            <p className="mt-2 text-sm leading-relaxed">
              {listing.communitySubmitted ? "Category the maker selected. " : null}
              {template.bestFit}
            </p>
          </div>
          <div>
            <p className="kicker">Not for</p>
            <p className="mt-2 text-sm leading-relaxed">{template.notFor}</p>
          </div>
        </div>
      </section>

      {listing.features.length ? (
        <section id="features" className="listing-section mt-10">
          <h2 className="font-semibold tracking-tight text-2xl">{template.featuresHeading}</h2>
          <ul className="mt-3 list-disc pl-5">
            {listing.features.map((feature) => (
              <li key={feature} className="mt-2">
                <InlineCompanyText text={feature} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {hasPricingBlock ? (
        <section id="pricing" className="listing-section mt-10">
          <h2 className="font-semibold tracking-tight text-2xl">{template.pricingHeading}</h2>
          <p className="mt-3 text-[var(--muted)] leading-relaxed">{template.pricingLead}</p>
          {template.pricingDetail ? (
            <p className="mt-3 text-[var(--muted)]">
              <InlineCompanyText text={template.pricingDetail} />
            </p>
          ) : null}
          {listing.pricing.length ? (
            <p className="mt-2 text-sm">{listing.pricing.map((item) => pricingTitle(item)).join(" · ")}</p>
          ) : null}
          <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">{template.pricingNote}</p>
          <p className="mt-3 text-sm text-[var(--muted)]">{template.freeAnswer}</p>
          {listing.pricingPageUrl ? (
            <p className="mt-3">
              <a className="text-sm text-[var(--link)]" href={listing.pricingPageUrl} rel="noreferrer">
                Pricing page
              </a>
            </p>
          ) : null}
          {listing.revenueSourceUrl ? (
            <p className="mt-2">
              <a className="text-sm text-[var(--link)]" href={listing.revenueSourceUrl} rel="noreferrer">
                Public revenue source
              </a>
            </p>
          ) : null}
        </section>
      ) : null}

      {listing.html.trim() ? (
        <section id="details" className="listing-section mt-10">
          <h2 className="font-semibold tracking-tight text-2xl">{listing.name} details</h2>
          <div className="mt-4">
            <MarkdownBody html={listing.html} />
          </div>
        </section>
      ) : null}

      {template.faq.length ? (
        <section id="faq" className="listing-section mt-10">
          <h2 className="font-semibold tracking-tight text-2xl">{template.faqHeading}</h2>
          <div className="mt-4 grid gap-6">
            {template.faq.map((item) => (
              <div key={item.question}>
                <h3 className="text-xl font-semibold tracking-tight">{item.question}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{item.answer}</p>
                {item.sources.length ? (
                  <p className="mt-2 text-sm leading-relaxed">
                    {item.sources.map((source, index) => (
                      <span key={source.href}>
                        {index ? " · " : null}
                        <a className="text-[var(--link)]" href={source.href} rel="noreferrer">
                          {source.label}
                        </a>
                      </span>
                    ))}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {template.alternatives.length ? (
        <section id="alternatives" className="listing-section mt-10">
          <h2 className="font-semibold tracking-tight text-2xl">{template.alternativesHeading}</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Other listings that share a category, use, or tag. Not a ranking. Useful when searching for the best{" "}
            {template.categoryLabel.toLowerCase()} tools like {listing.name}.
          </p>
          <ul className="mt-4 grid gap-3">
            {template.alternatives.map((item) => {
              const compareHref =
                template.compareLinks.find((link) => link.href.includes(item.listing.slug))?.href ||
                `/directory/${item.listing.slug}`;
              return (
                <li key={item.listing.slug} className="rounded-2xl border border-[var(--stroke)] bg-white px-3 py-3">
                  <ListingRow listing={item.listing} />
                  <p className="mt-1 px-1 text-sm leading-relaxed text-[var(--muted)]">{item.reason}</p>
                  <p className="mt-1 px-1 text-sm leading-relaxed text-[var(--muted)]">
                    Fit on file: {item.fitLine}
                  </p>
                  <p className="mt-1 px-1 text-sm leading-relaxed text-[var(--muted)]">
                    Pricing on file: {item.pricingLine}
                  </p>
                  <p className="mt-2 px-1 text-sm">
                    <Link className="text-[var(--link)] underline" href={compareHref}>
                      {listing.name} vs {item.listing.name}
                    </Link>
                    {" · "}
                    <Link className="text-[var(--link)] underline" href={`/directory/${item.listing.slug}`}>
                      Full {item.listing.name} listing
                    </Link>
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {relatedTools.length ? (
        <section id="related-tools" className="listing-section mt-10">
          <h2 className="font-semibold tracking-tight text-2xl">Related tools</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Other directory listings often compared with {listing.name}.
          </p>
          <ul className="mt-4 grid gap-3">
            {relatedTools.map((item) => (
              <li key={item.slug} className="rounded-2xl border border-[var(--stroke)] bg-white px-3 py-3">
                <ListingRow listing={item} />
                <p className="mt-1 px-1 text-sm leading-relaxed text-[var(--muted)]">{item.summary}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <ListingRank rank={rank} />

      {reading.length ? (
        <section id="reports" className="listing-section mt-10">
          <h2 className="font-semibold tracking-tight text-2xl">From our reports</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Original reports, benchmarks, and notes on this site that discuss this product or its category.
          </p>
          <ul className="mt-4 grid gap-3">
            {reading.map((item) => (
              <li key={item.href} className="rounded-2xl border border-[var(--stroke)] bg-white px-4 py-4">
                <p className="kicker">{item.kind}</p>
                <Link href={item.href} className="mt-1 inline-block font-semibold text-[var(--fg)]">
                  {item.title}
                </Link>
                <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">{item.reason}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {listing.tags.length ? (
        <section className="mt-10">
          <h2 className="font-semibold tracking-tight text-2xl">{listing.name} tags</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {listing.tags.map((tag) => (
              <Link key={tag} href={`/directory/tag/${tag}`} className="chip">
                {tag}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {socials.length ? (
        <section id="social" className="mt-10">
          <h2 className="font-semibold tracking-tight text-2xl">{listing.name} links</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {socials.map((link) => (
              <a key={link.title} className="chip" href={link.href} rel="noreferrer">
                {link.title}
              </a>
            ))}
          </div>
        </section>
      ) : null}
    </article>
  );
}
