import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { EmptyState } from "@/components/EmptyState";
import { ListYourAgent } from "@/components/ListYourAgent";
import { ListingCard } from "@/components/ListingCard";
import { ListingProfile } from "@/components/ListingProfile";
import {
  categoryTitle,
  collectionBySlug,
  directoryCollections,
  getDirectoryListing,
  getDirectoryListings,
  listingsForCollection,
} from "@/lib/directory";
import type { DirectoryCategory } from "@/lib/directory-meta";
import { communityListingIsIndexable } from "@/lib/indexing";
import { buildListingTemplate } from "@/lib/listing-template";
import { listingSupplement } from "@/lib/listing-supplements";
import {
  JsonLd,
  breadcrumbJsonLd,
  defaultMetadata,
  faqPageJsonLd,
  softwareApplicationJsonLd,
  webPageJsonLd,
} from "@/lib/seo";

export async function generateStaticParams() {
  const listings = await getDirectoryListings();
  const listingParams = listings.map((listing) => ({ slug: listing.slug }));
  const collectionParams = directoryCollections.map((collection) => ({ slug: collection.slug }));
  return [...listingParams, ...collectionParams];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const collection = collectionBySlug(slug);
  if (collection) {
    const listings = await getDirectoryListings();
    const filled = listingsForCollection(listings, slug).length > 0;
    return defaultMetadata(collection.title, collection.summary, `/directory/${slug}`, { index: filled });
  }
  const listing = await getDirectoryListing(slug);
  if (!listing) return {};
  const listings = await getDirectoryListings();
  const template = buildListingTemplate(listing, listings);
  const headline =
    listing.absoluteTitle && listing.title?.trim()
      ? listing.title.trim()
      : listing.title?.trim() || template.pageTitle;
  return defaultMetadata(headline, template.metaDescription, `/directory/${listing.slug}`, {
    index: communityListingIsIndexable(listing),
    absoluteTitle: listing.absoluteTitle === true,
  });
}

export default async function DirectorySlugPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const all = await getDirectoryListings();
  const collection = collectionBySlug(slug);
  if (collection) {
    const items = listingsForCollection(all, slug);
    return (
      <>
        <Breadcrumbs
          items={[
            { name: "Home", path: "/" },
            { name: "Directory", path: "/directory" },
            { name: collection.title, path: `/directory/${slug}` },
          ]}
        />
        <div className="mx-auto max-w-6xl px-4 pb-20 pt-12">
          <p className="kicker">Collection</p>
          <h1 className="display mt-3 text-5xl">{collection.title}</h1>
          <p className="mt-4 max-w-2xl text-[var(--muted)]">{collection.summary}</p>
          {items.length ? (
            <div className="mt-8 grid gap-4 md:grid-cols-2">
              {items.map((listing) => (
                <ListingCard key={listing.slug} listing={listing} logoLoading="lazy" />
              ))}
            </div>
          ) : null}
          <ListYourAgent />
          {items.length ? null : (
            <div className="mt-8">
              <EmptyState
                title="Nothing in this collection yet"
                body="Listings show up here only after a real entry is filed. Nothing is ranked to fill the page."
                href="/directory"
                cta="Browse the directory"
              />
            </div>
          )}
        </div>
      </>
    );
  }

  const listing = await getDirectoryListing(slug);
  if (!listing) notFound();
  const supplement = listingSupplement(listing.slug);
  const modified = supplement?.checkedOn ?? listing.lastVerified;
  const template = buildListingTemplate(listing, all);
  const sameAs = [listing.website, listing.socials?.github, listing.socials?.productHunt].filter(
    (value): value is string => Boolean(value),
  );

  return (
    <>
      <JsonLd
        data={[
          webPageJsonLd({
            title: listing.title?.trim() || template.pageTitle,
            description: template.metaDescription,
            path: `/directory/${listing.slug}`,
            dateModified: modified,
            datePublished: listing.communitySubmitted ? listing.lastVerified : undefined,
          }),
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Directory", path: "/directory" },
            {
              name: categoryTitle(listing.category as DirectoryCategory),
              path: `/directory/category/${listing.category}`,
            },
            { name: listing.name, path: `/directory/${listing.slug}` },
          ]),
          ...(template.faqForJsonLd.length ? [faqPageJsonLd(template.faqForJsonLd)] : []),
          softwareApplicationJsonLd({
            name: listing.name,
            url: `/directory/${listing.slug}`,
            sameAs: sameAs.length ? sameAs : listing.website,
            description: template.definition,
            applicationCategory:
              listing.category === "coding-agents" ||
              listing.category === "agent-frameworks" ||
              listing.category === "developer-tools"
                ? "DeveloperApplication"
                : listing.category === "productivity" || listing.category === "automation"
                  ? "BusinessApplication"
                  : undefined,
            isAccessibleForFree: template.isFree || undefined,
            ...(numericOffer(listing.startingPrice)
              ? { offers: { price: numericOffer(listing.startingPrice)!, priceCurrency: "USD" } }
              : {}),
          }),
        ]}
      />
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Directory", path: "/directory" },
          {
            name: categoryTitle(listing.category as DirectoryCategory),
            path: `/directory/category/${listing.category}`,
          },
          { name: listing.name, path: `/directory/${listing.slug}` },
        ]}
      />
      <ListingProfile listing={listing} listings={all} />
    </>
  );
}

function numericOffer(startingPrice?: string) {
  if (!startingPrice) return null;
  const match = startingPrice.replace(/,/g, "").match(/(\d+(?:\.\d+)?)/);
  return match ? match[1] : null;
}
