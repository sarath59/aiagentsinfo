import { isSpamListing } from "@/lib/indexing";
import { cachedMakerLogo } from "@/lib/maker-logos";
import { contentDir, loadMarkdownCollection } from "@/lib/markdown";
import { canonicalPlatforms } from "@/lib/listing-platforms";
import { approvedSubmissionListings } from "@/lib/submission-files";
import { storedSubmission, storedSubmissions } from "@/lib/submission-store";
import { RESERVED_DIRECTORY_SLUGS, submissionToListing, type ToolSubmission } from "@/lib/submissions";
import type { DirectoryCategory, PricingModel } from "@/lib/directory-meta";

export {
  billingPeriodTitle,
  categoryPageTitle,
  categorySummaries,
  categoryTitle,
  directoryCategories,
  pricingModels,
  pricingTitle,
} from "@/lib/directory-meta";
export type { BillingPeriod, DirectoryCategory, PricingModel } from "@/lib/directory-meta";

export const directoryCollections = [
  {
    slug: "new",
    title: "New this week",
    field: "newThisWeek",
    summary:
      "Listings the desk flagged as new this week. The flag is an editorial label, not a count of clicks or signups.",
  },
  {
    slug: "trending",
    title: "Trending",
    field: "trending",
    summary:
      "Listings the desk flagged as trending. Nothing on this page is ordered by traffic, and an empty page means the flag has not been used.",
  },
  {
    slug: "editors-picks",
    title: "Editor's picks",
    field: "editorsPick",
    summary:
      "Listings an editor flagged for a closer look. This is not a scored ranking and it does not mean other listings failed a test.",
  },
] as const;

export type DirectoryFrontmatter = {
  name: string;
  /** Search title when it should differ from the product name used as the H1. */
  title?: string;
  /** When true, the title tag is the title alone, so it can stay under 60 characters. */
  absoluteTitle?: boolean;
  vendor: string;
  website: string;
  /** Public path such as /logos/claude.png. Empty when no official logo was found. */
  logo?: string;
  summary: string;
  category: DirectoryCategory;
  tags: string[];
  pricing: PricingModel[];
  useCases: string[];
  audiences: string[];
  features: string[];
  pricingSummary: string;
  startingPrice?: string;
  billingPeriod?: string;
  pricingPageUrl?: string;
  revenueSourceUrl?: string;
  /** Optional docs / API reference URL. */
  docsUrl?: string;
  /** Platform flags: web, api, cli, mcp, self-hosted. */
  platforms?: string[];
  /** One-line maker/desk note: who it is best for. */
  bestFor?: string;
  /** One-line maker/desk note: who should skip it. */
  notFor?: string;
  socials?: {
    x?: string;
    linkedin?: string;
    github?: string;
    youtube?: string;
    discord?: string;
    instagram?: string;
    productHunt?: string;
  };
  lastVerified: string;
  sample?: boolean;
  newThisWeek?: boolean;
  trending?: boolean;
  editorsPick?: boolean;
  sponsored?: boolean;
  communitySubmitted?: boolean;
};

export type DirectoryListing = {
  slug: string;
  html: string;
} & DirectoryFrontmatter;

export type DirectoryFilters = {
  q?: string;
  category?: string;
  pricing?: string;
  useCase?: string;
  audience?: string;
  tag?: string;
};

/** One load per worker process — SSG was re-parsing every listing on every page. */
let directoryListingsPromise: Promise<DirectoryListing[]> | null = null;

async function loadDirectoryListings(): Promise<DirectoryListing[]> {
  const docs = await loadMarkdownCollection<DirectoryFrontmatter>(
    contentDir("directory"),
  );
  const fromMarkdown = docs
    .map((doc) => ({
      slug: doc.slug,
      html: doc.html,
      ...doc.data,
    }))
    .filter((listing) => listing.sample !== true);
  const approved = approvedSubmissionListings(fromMarkdown.map((listing) => listing.slug));
  const stored = storedListings(await storedSubmissions(), [...fromMarkdown, ...approved]);
  return [...fromMarkdown, ...approved, ...stored]
    .filter((listing) => !isSpamListing(listing))
    .map(withCachedLogo)
    .map(normalizeListingExtras)
    .sort((a, b) => a.name.localeCompare(b.name));
}

function normalizeListingExtras(listing: DirectoryListing): DirectoryListing {
  const platforms = canonicalPlatforms(listing.platforms);
  const docsUrl = typeof listing.docsUrl === "string" ? listing.docsUrl.trim() : "";
  const bestFor = typeof listing.bestFor === "string" ? listing.bestFor.trim() : "";
  const notFor = typeof listing.notFor === "string" ? listing.notFor.trim() : "";
  return {
    ...listing,
    platforms: platforms.length ? platforms : undefined,
    docsUrl: docsUrl || undefined,
    bestFor: bestFor || undefined,
    notFor: notFor || undefined,
  };
}

export async function getDirectoryListings(): Promise<DirectoryListing[]> {
  if (!directoryListingsPromise) {
    directoryListingsPromise = loadDirectoryListings();
  }
  return directoryListingsPromise;
}

/** A stored row whose slug is already a page is skipped and logged, so one row cannot break the build. */
function storedListings(submissions: ToolSubmission[], existing: { slug: string }[]) {
  const taken = new Set(existing.map((listing) => listing.slug));
  const listings = [];
  for (const submission of submissions) {
    if (taken.has(submission.slug) || RESERVED_DIRECTORY_SLUGS.has(submission.slug)) {
      console.error(`[directory] stored submission "${submission.slug}" clashes with an existing page and was skipped.`);
      continue;
    }
    taken.add(submission.slug);
    listings.push(submissionToListing(submission));
  }
  return listings;
}

function withCachedLogo<T extends { slug: string; logo?: string }>(listing: T): T {
  const logo = cachedMakerLogo(listing.slug, listing.logo);
  if ((listing.logo ?? "") === logo) return listing;
  return { ...listing, logo };
}

export async function getDirectoryListing(slug: string): Promise<DirectoryListing | undefined> {
  const listings = await getDirectoryListings();
  const listed = listings.find((listing) => listing.slug === slug);
  if (listed || RESERVED_DIRECTORY_SLUGS.has(slug)) return listed;
  const submission = await storedSubmission(slug);
  if (!submission) return undefined;
  const listing = withCachedLogo(submissionToListing(submission));
  return isSpamListing(listing) ? undefined : listing;
}

export function filterDirectory(
  listings: DirectoryListing[],
  filters: DirectoryFilters,
) {
  const q = filters.q?.trim().toLowerCase();
  return listings.filter((listing) => {
    if (filters.category && listing.category !== filters.category) return false;
    if (filters.pricing && !listing.pricing.includes(filters.pricing as PricingModel)) {
      return false;
    }
    if (filters.useCase && !listing.useCases.includes(filters.useCase)) return false;
    if (filters.audience && !listing.audiences.includes(filters.audience)) return false;
    if (filters.tag && !listing.tags.includes(filters.tag)) return false;
    if (q) {
      const haystack = [
        listing.name,
        listing.vendor,
        listing.summary,
        listing.tags.join(" "),
        listing.useCases.join(" "),
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function listingSocialLinks(listing: DirectoryListing) {
  const socials = listing.socials;
  if (!socials) return [];
  const items = [
    ["X", socials.x],
    ["LinkedIn", socials.linkedin],
    ["GitHub", socials.github],
    ["YouTube", socials.youtube],
    ["Discord", socials.discord],
    ["Instagram", socials.instagram],
    ["Product Hunt", socials.productHunt],
  ] as const;
  return items.flatMap(([title, href]) => (href ? [{ title, href }] : []));
}

export function relatedListings(
  listing: DirectoryListing,
  all: DirectoryListing[],
  limit = 3,
) {
  return all
    .filter((other) => other.slug !== listing.slug)
    .map((other) => {
      let score = 0;
      if (other.category === listing.category) score += 3;
      score += other.tags.filter((tag) => listing.tags.includes(tag)).length;
      score += other.useCases.filter((useCase) =>
        listing.useCases.includes(useCase),
      ).length;
      return { other, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.other);
}

export function collectionBySlug(slug: string) {
  return directoryCollections.find((collection) => collection.slug === slug);
}

export function listingsForCollection(
  listings: DirectoryListing[],
  slug: string,
) {
  const collection = collectionBySlug(slug);
  if (!collection) return [];
  return listings.filter((listing) => listing[collection.field]);
}

export function allTags(listings: DirectoryListing[]) {
  return Array.from(new Set(listings.flatMap((listing) => listing.tags))).sort();
}

export function allUseCases(listings: DirectoryListing[]) {
  return Array.from(
    new Set(listings.flatMap((listing) => listing.useCases)),
  ).sort();
}
