import type { ComparisonPage } from "@/lib/comparisons";
import { comparisonsForCategory } from "@/lib/comparisons";
import type { DirectoryListing } from "@/lib/directory";
import {
  buildDirectoryBestPage,
  directoryBestSpecsForCategory,
} from "@/lib/directory-best";
import { listingIsSubstantial } from "@/lib/listing-scan";

export type UseCaseHub = {
  slug: string;
  title: string;
  heading: string;
  summary: string;
  lead: string[];
  /** Match directory listing.useCases values. */
  useCases: string[];
  /** Related directory categories to pull listings from. */
  categories: string[];
  relatedPaths: { href: string; label: string }[];
  minListings: number;
};

export const USE_CASE_HUBS: UseCaseHub[] = [
  {
    slug: "coding",
    title: "AI tools for coding",
    heading: "AI tools for coding",
    summary:
      "Coding agents, frameworks, and developer tools listed for coding jobs — with links to sourced comparisons.",
    lead: [
      "This hub gathers directory listings tagged for coding, plus the coding-agent and framework tables already checked on this site.",
      "It is a map of what is on file, not a claim that one tool writes better code.",
    ],
    useCases: ["coding", "development"],
    categories: ["coding-agents", "agent-frameworks", "developer-tools"],
    relatedPaths: [
      { href: "/best/ai-coding-agents", label: "Best AI coding agents" },
      { href: "/best/ai-agent-frameworks", label: "Best AI agent frameworks" },
      { href: "/best/ai-agent-harnesses", label: "Best AI agent harnesses" },
      { href: "/directory/category/coding-agents", label: "Coding agents category" },
    ],
    minListings: 6,
  },
  {
    slug: "video",
    title: "AI tools for video",
    heading: "AI tools for video",
    summary:
      "Video and image-video listings for generation and repurposing, with directory comparisons when they qualify.",
    lead: [
      "Use this hub when the job is generating or editing video with AI — not a full NLE bake-off.",
      "Prefer rows with API or MCP flags when an agent must call the generator.",
    ],
    useCases: ["video"],
    categories: ["video", "image-video"],
    relatedPaths: [
      { href: "/best/ai-video-tools", label: "Best AI video tools (directory)" },
      { href: "/directory/category/video", label: "Video category" },
      { href: "/research/ai-video-generators-agents-can-call-november-2026", label: "Generators an agent can call" },
    ],
    minListings: 6,
  },
  {
    slug: "voice",
    title: "AI tools for voice",
    heading: "AI tools for voice",
    summary: "Speech, TTS, and voice-agent listings clustered for voice jobs.",
    lead: [
      "Voice products here span text-to-speech and outbound voice agents. Consent and telephony rules are yours to check.",
      "Open the directory voice best-of when you want pricing and platform cells side by side.",
    ],
    useCases: ["voice"],
    categories: ["voice"],
    relatedPaths: [
      { href: "/best/ai-voice-tools", label: "Best AI voice tools (directory)" },
      { href: "/directory/category/voice", label: "Audio / voice category" },
      { href: "/reports/voice-agents-next-6-months", label: "Voice agents, next 6 months" },
    ],
    minListings: 4,
  },
  {
    slug: "shopping",
    title: "AI tools for shopping",
    heading: "AI tools for shopping",
    summary: "Shopping agents and commerce-adjacent listings, with the sourced shopping comparison.",
    lead: [
      "Shopping agents can search and compare; checkout only works when the product documents a pay path.",
      "The sourced shopping table remains the place for checkout and seller facts.",
    ],
    useCases: ["shopping", "ecommerce"],
    categories: ["shopping-agents", "ecommerce"],
    relatedPaths: [
      { href: "/best/ai-agents-for-shopping", label: "Best AI agent for shopping" },
      { href: "/directory/category/shopping-agents", label: "Shopping agents category" },
      { href: "/reports/ai-shopping-agents-next-30-days", label: "Shopping agents, next 30 days" },
    ],
    minListings: 2,
  },
  {
    slug: "marketing",
    title: "AI tools for marketing",
    heading: "AI tools for marketing",
    summary: "Marketing and social listings for campaigns, outreach, and publishing.",
    lead: [
      "This hub mixes marketing and social-media directory rows that share campaign or publishing jobs.",
      "It does not rank creative quality.",
    ],
    useCases: ["marketing", "social"],
    categories: ["marketing", "social-media"],
    relatedPaths: [
      { href: "/best/ai-marketing-tools", label: "Best AI marketing tools (directory)" },
      { href: "/best/ai-social-media-tools", label: "Best AI social media tools (directory)" },
      { href: "/directory/category/marketing", label: "Marketing category" },
    ],
    minListings: 6,
  },
];

export function useCaseHub(slug: string) {
  return USE_CASE_HUBS.find((item) => item.slug === slug) ?? null;
}

/** Indexable use-case hubs that match a listing’s category or useCases. */
export function useCaseHubsForListing(
  listing: { category: string; useCases: string[] },
  all: DirectoryListing[],
) {
  return USE_CASE_HUBS.filter((hub) => {
    const catHit = hub.categories.includes(listing.category);
    const useHit = listing.useCases.some((item) => hub.useCases.includes(item));
    return (catHit || useHit) && useCaseHubIsIndexable(hub, all);
  });
}

export function listingsForUseCase(hub: UseCaseHub, all: DirectoryListing[]) {
  const bySlug = new Map<string, DirectoryListing>();
  for (const listing of all) {
    const useHit = listing.useCases.some((item) => hub.useCases.includes(item));
    const catHit = hub.categories.includes(listing.category);
    if (!useHit && !catHit) continue;
    if (!listingIsSubstantial(listing)) continue;
    bySlug.set(listing.slug, listing);
  }
  return [...bySlug.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function useCaseHubIsIndexable(hub: UseCaseHub, all: DirectoryListing[]) {
  return listingsForUseCase(hub, all).length >= hub.minListings;
}

export function bestPagesForUseCase(hub: UseCaseHub, all: DirectoryListing[]): ComparisonPage[] {
  const sourced = hub.categories.flatMap((category) => comparisonsForCategory(category));
  const directory = hub.categories.flatMap((category) =>
    directoryBestSpecsForCategory(category)
      .map((spec) => buildDirectoryBestPage(spec, all))
      .filter((page): page is ComparisonPage => Boolean(page)),
  );
  const seen = new Set<string>();
  const out: ComparisonPage[] = [];
  for (const page of [...sourced, ...directory]) {
    if (seen.has(page.path)) continue;
    seen.add(page.path);
    out.push(page);
  }
  return out;
}
