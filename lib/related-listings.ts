import type { DirectoryListing } from "@/lib/directory";
import { communityListingIsIndexable } from "@/lib/indexing";
import { listingIsSubstantial } from "@/lib/listing-scan";
import { USE_CASE_HUBS } from "@/lib/use-cases";

/** Map content topics / blog categories onto directory categories and use-case hubs. */
const TOPIC_CATEGORY: Record<string, string[]> = {
  shopping: ["shopping-agents", "ecommerce"],
  harnesses: ["agent-frameworks", "coding-agents"],
  "how-agents-work": ["ai-agents", "agent-frameworks"],
  "tools-saas": ["productivity", "developer-tools", "ai-agents"],
  "task-performance": ["coding-agents", "productivity"],
  education: ["education"],
  research: ["research", "developer-tools"],
  news: ["ai-agents"],
  coding: ["coding-agents", "developer-tools", "agent-frameworks"],
  voice: ["voice"],
  video: ["video", "image-video"],
  marketing: ["marketing", "social-media"],
  seo: ["seo"],
  sales: ["sales"],
  support: ["customer-support"],
  "customer-support": ["customer-support"],
};

const TOPIC_USE_CASE: Record<string, string[]> = {
  shopping: ["shopping"],
  harnesses: ["coding"],
  coding: ["coding"],
  voice: ["voice"],
  video: ["video"],
  marketing: ["marketing"],
  "tools-saas": ["coding", "marketing"],
};

export type RelatedListingLink = {
  href: string;
  title: string;
  summary: string;
  kicker: string;
};

function isLinkable(listing: DirectoryListing) {
  return listingIsSubstantial(listing) && communityListingIsIndexable(listing);
}

function scoreListing(
  listing: DirectoryListing,
  categories: Set<string>,
  useCases: Set<string>,
) {
  let score = 0;
  if (categories.has(listing.category)) score += 4;
  score += listing.useCases.filter((item) => useCases.has(item)).length * 2;
  if (listing.editorsPick) score += 2;
  if (listing.trending) score += 1;
  if (!listing.communitySubmitted) score += 2;
  if (listing.features.length >= 2) score += 1;
  return score;
}

/**
 * Pick substantial, indexable directory listings related to article topics.
 * Prefer desk listings and editor picks so crawl priority flows to stronger pages.
 */
export function relatedDirectoryListings(
  input: { topics?: string[]; categories?: string[]; useCases?: string[] },
  all: DirectoryListing[],
  limit = 6,
): RelatedListingLink[] {
  const categories = new Set<string>(input.categories ?? []);
  const useCases = new Set<string>(input.useCases ?? []);
  for (const topic of input.topics ?? []) {
    for (const category of TOPIC_CATEGORY[topic] ?? []) categories.add(category);
    for (const useCase of TOPIC_USE_CASE[topic] ?? []) useCases.add(useCase);
  }
  if (!categories.size && !useCases.size) return [];

  return all
    .filter(isLinkable)
    .map((listing) => ({
      listing,
      score: scoreListing(listing, categories, useCases),
    }))
    .filter((entry) => entry.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.listing.lastVerified.localeCompare(a.listing.lastVerified) ||
        a.listing.name.localeCompare(b.listing.name),
    )
    .slice(0, limit)
    .map((entry) => ({
      href: `/directory/${entry.listing.slug}`,
      title: entry.listing.name,
      summary: entry.listing.summary,
      kicker: "Directory",
    }));
}

/** Hub links (use-case + category) that match the same topic cluster. */
export function relatedDirectoryHubs(topics: string[] = []) {
  const categoryHrefs = new Map<string, { href: string; title: string }>();
  const useCaseHrefs = new Map<string, { href: string; title: string }>();
  for (const topic of topics) {
    for (const category of TOPIC_CATEGORY[topic] ?? []) {
      categoryHrefs.set(category, {
        href: `/directory/category/${category}`,
        title: category.replace(/-/g, " "),
      });
    }
    for (const slug of TOPIC_USE_CASE[topic] ?? []) {
      const hub = USE_CASE_HUBS.find((item) => item.slug === slug);
      if (hub) {
        useCaseHrefs.set(slug, { href: `/use-cases/${slug}`, title: hub.title });
      }
    }
  }
  return {
    categories: [...categoryHrefs.values()],
    useCases: [...useCaseHrefs.values()],
  };
}

export function priorityDirectoryListings(all: DirectoryListing[], limit = 12) {
  return all
    .filter(isLinkable)
    .sort((a, b) => {
      const rank = (listing: DirectoryListing) =>
        (listing.editorsPick ? 4 : 0) +
        (listing.trending ? 2 : 0) +
        (listing.newThisWeek ? 1 : 0) +
        (listing.communitySubmitted ? 0 : 3);
      return rank(b) - rank(a) || b.lastVerified.localeCompare(a.lastVerified);
    })
    .slice(0, limit);
}
