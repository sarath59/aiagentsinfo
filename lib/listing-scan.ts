import { audiences } from "@/lib/site";
import { communityListingIsIndexable, visibleText, wordCount } from "@/lib/indexing";
import { toolTypes } from "@/lib/submissions";
import {
  categorySummaries,
  categoryTitle,
  pricingTitle,
  type DirectoryCategory,
} from "@/lib/directory-meta";
import type { DirectoryListing } from "@/lib/directory";

export type ListingAlternative = {
  listing: DirectoryListing;
  reason: string;
  /** Short pricing on file for alternatives UI. */
  pricingLine: string;
  /** Short fit line for alternatives UI. */
  fitLine: string;
};

export type ProfileSection = {
  id: string;
  label: string;
};

/** Submission "type" values are not a reason to call two products alternatives. */
const GENERIC_TAGS = new Set<string>(toolTypes.map((item) => item.slug));

export function firstSentence(value: string) {
  const text = value.replace(/\s+/g, " ").trim();
  const match = text.match(/^[\s\S]*?[.!?](?=\s|$)/);
  return (match ? match[0] : text).trim();
}

export function textAfterSentence(value: string, sentence: string) {
  return value.replace(/\s+/g, " ").trim().slice(sentence.length).trim();
}

/** Keep a sourced note short enough for the intro without cutting mid-word when a sentence fits. */
export function conciseText(value: string, max = 280) {
  const text = value.replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  const sentences = text.match(/[^.!?]+[.!?]+(?:\s|$)/g);
  if (!sentences?.length) return `${text.slice(0, max - 1).trim()}…`;
  let out = "";
  for (const sentence of sentences) {
    const piece = sentence.trim();
    const next = out ? `${out} ${piece}` : piece;
    if (next.length > max) {
      if (!out) return `${piece.slice(0, max - 1).trim()}…`;
      break;
    }
    out = next;
  }
  return out;
}

/**
 * Strong enough to feed compares, alternatives, and directory-best tables.
 * Community and editorial share the same bar so a 50-word indexable blurb
 * cannot alone unlock an X-vs-Y page.
 */
export function listingIsSubstantial(listing: DirectoryListing) {
  if (!communityListingIsIndexable(listing)) return false;
  const words = wordCount(visibleText(listing.html));
  return words >= 40 || listing.features.length >= 2 || listing.pricingSummary.trim().length > 80;
}

export function bestFitSummary(listing: DirectoryListing) {
  const category =
    categorySummaries[listing.category as DirectoryCategory] ?? categoryTitle(listing.category);
  const uses = listing.useCases.length ? ` Listed use: ${listing.useCases.join(", ")}.` : "";
  const audience = listing.audiences.flatMap((slug) => {
    const title = audiences.find((item) => item.slug === slug)?.title;
    return title ? [title] : [];
  });
  const audienceLine = audience.length ? ` Listed audience: ${audience.join(", ")}.` : "";
  return `${category}${uses}${audienceLine}`;
}

/** Minimum overlap for a cross-category peer; same-category always qualifies. */
const MIN_CROSS_CATEGORY_SCORE = 2;

/** Default compare / alternatives cap per listing (quality-gated pSEO). */
export const LISTING_COMPARE_PEER_LIMIT = 2;

export function listingPeerOverlap(a: DirectoryListing, b: DirectoryListing) {
  const sameCategory = a.category === b.category;
  const uses = b.useCases.filter((useCase) => a.useCases.includes(useCase));
  const tags = b.tags.filter((tag) => a.tags.includes(tag) && !GENERIC_TAGS.has(tag));
  const score = (sameCategory ? 3 : 0) + uses.length + tags.length;
  return { sameCategory, uses, tags, score };
}

/** True when two listings are close enough to compare without inventing junk. */
export function listingsAreComparablePeers(a: DirectoryListing, b: DirectoryListing) {
  if (a.slug === b.slug) return false;
  const { sameCategory, score } = listingPeerOverlap(a, b);
  return sameCategory || score >= MIN_CROSS_CATEGORY_SCORE;
}

function peerDifferentiation(a: DirectoryListing, b: DirectoryListing) {
  let score = 0;
  if (a.pricing.join("|") !== b.pricing.join("|")) score += 1;
  if ((a.startingPrice || "").trim() !== (b.startingPrice || "").trim()) score += 1;
  if (a.features.slice(0, 4).join("|") !== b.features.slice(0, 4).join("|")) score += 1;
  if ((a.bestFor || "").trim() !== (b.bestFor || "").trim()) score += 1;
  return score;
}

export function listingAlternatives(
  listing: DirectoryListing,
  all: DirectoryListing[],
  limit = LISTING_COMPARE_PEER_LIMIT,
): ListingAlternative[] {
  return all
    .filter((other) => other.slug !== listing.slug)
    .map((other) => {
      const overlap = listingPeerOverlap(listing, other);
      return {
        other,
        ...overlap,
        differentiation: peerDifferentiation(listing, other),
      };
    })
    .filter((entry) => entry.sameCategory || entry.score >= MIN_CROSS_CATEGORY_SCORE)
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.differentiation - a.differentiation ||
        a.other.name.localeCompare(b.other.name),
    )
    .slice(0, limit)
    .map((entry) => ({
      listing: entry.other,
      reason: alternativeReason(entry),
      pricingLine: alternativePricingLine(entry.other),
      fitLine: alternativeFitLine(entry.other),
    }));
}

function alternativePricingLine(listing: DirectoryListing) {
  if (listing.startingPrice?.trim()) return listing.startingPrice.trim();
  if (listing.pricing.length) {
    return listing.pricing.map((item) => pricingTitle(item)).join(", ");
  }
  const summary = listing.pricingSummary.replace(/\s+/g, " ").trim();
  return summary ? conciseText(summary, 90) : "Pricing not listed";
}

function alternativeFitLine(listing: DirectoryListing) {
  if (listing.bestFor?.trim()) return conciseText(listing.bestFor, 120);
  return conciseText(listing.summary, 120);
}

export function alternativeReason(entry: {
  other: DirectoryListing;
  sameCategory: boolean;
  uses: string[];
  tags: string[];
}) {
  const parts: string[] = [];
  if (entry.sameCategory) parts.push(`Same category, ${categoryTitle(entry.other.category)}`);
  if (entry.uses.length) parts.push(`also listed for ${entry.uses.join(", ")}`);
  else if (entry.tags.length) parts.push(`shared tags: ${entry.tags.slice(0, 3).join(", ")}`);
  if (!parts.length) return "Listed here because the directory records overlap with this product.";
  const sentence = parts.join("; ");
  return sentence.endsWith(".") ? sentence : `${sentence}.`;
}

export function profileSections(input: {
  substantial: boolean;
  hasFeatures: boolean;
  hasPricing: boolean;
  hasAlternatives: boolean;
  hasResearch: boolean;
}): ProfileSection[] {
  if (!input.substantial) return [];
  const sections: ProfileSection[] = [{ id: "overview", label: "Overview" }];
  if (input.hasFeatures) sections.push({ id: "features", label: "Features" });
  if (input.hasPricing) sections.push({ id: "pricing", label: "Pricing" });
  if (input.hasAlternatives) sections.push({ id: "alternatives", label: "Alternatives" });
  if (input.hasResearch) sections.push({ id: "reports", label: "Research" });
  return sections.length > 1 ? sections : [];
}
