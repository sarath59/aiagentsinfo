import type { DirectoryListing } from "@/lib/directory";
import {
  categoryPageTitle,
  categorySummaries,
  categoryTitle,
  pricingTitle,
  type DirectoryCategory,
} from "@/lib/directory-meta";
import { comparePath } from "@/lib/listing-compare-path";
import { listingAlternatives, listingIsSubstantial } from "@/lib/listing-scan";
import { formatDate } from "@/lib/utils";

/** Categories below this count stay as a short summary + grid (no hub essay). */
export const CATEGORY_HUB_MIN_LISTINGS = 3;

export type CategoryHubModel = {
  rich: boolean;
  lead: string;
  howToChooseHeading: string;
  howToChoose: string[];
  mixHeading: string;
  mixLines: string[];
  comparesHeading: string;
  compareLinks: { href: string; label: string }[];
  listingCount: number;
  newestVerified: string | null;
};

const HOW_TO_CHOOSE: Partial<Record<DirectoryCategory, string[]>> = {
  video: [
    "Decide whether you need prompt-to-video, image-to-video, or clip repurposing — few products do all three well.",
    "Check whether an API or MCP surface is on file if an agent must call the generator.",
    "Compare starting price and free/freemium flags on the listings; confirm the vendor pricing page before you buy.",
  ],
  "image-video": [
    "Separate still-image jobs from motion jobs; some rows are stronger on one side.",
    "Look at platform flags (web, API) when you need automation rather than a browser-only studio.",
    "Use the compare links for same-category pairs before treating any row as a default pick.",
  ],
  voice: [
    "Split text-to-speech, voice agents, and outbound calling — they are different products on this directory.",
    "Check plan credit units (characters vs minutes) on the listing pricing summary.",
    "Skip anything whose fit note does not match consent or telephony needs.",
  ],
  "coding-agents": [
    "Match the surface you will live in: IDE, terminal, or cloud agent.",
    "Read whether third-party models are included or metered separately.",
    "Open the sourced coding-agent best-of table when you need list prices side by side.",
  ],
  "agent-frameworks": [
    "A framework is not a finished agent product — pick it when you are building the loop yourself.",
    "Prefer rows that state licence and hosted vs self-hosted clearly.",
    "Use the frameworks and harnesses best-of pages for release and licence tables.",
  ],
  marketing: [
    "Separate content generation, outreach, and paid-media tooling.",
    "Check audience and use-case tags against your channel (social, email, ads).",
    "Compare pricing models on file; many marketing tools mix freemium and seat prices.",
  ],
  seo: [
    "Decide whether you need research, on-page drafting, or site audit — listings here span all three.",
    "Prefer tools whose docs or API flags match how you will automate.",
    "Treat directory pricing as a pointer to the vendor page, not a live crawl.",
  ],
  sales: [
    "Split prospecting, outreach sequences, and CRM helpers.",
    "Check whether the listing is agent-driven or classic SaaS automation.",
    "Use fit and not-for lines before pairing two outreach tools as alternatives.",
  ],
  "customer-support": [
    "Decide inbox assist vs site chat vs knowledge-grounded answers.",
    "Look for docs or API when you need to wire tickets to an agent.",
    "Compare free/freemium flags carefully — support seats often hide usage meters.",
  ],
  "social-media": [
    "Separate scheduling, generation, and reply/engagement agents.",
    "Check platform coverage implied by features (short video vs text posts).",
    "Use same-category compare pages when two schedulers look interchangeable.",
  ],
  productivity: [
    "Name the job (docs, slides, research notes) before comparing general assistants.",
    "Seat price and usage pools are often shared with a parent chat product — read the pricing summary.",
    "Skip tools whose not-for line matches your workflow.",
  ],
  "developer-tools": [
    "Confirm whether the listing is an SDK, gateway, or finished product.",
    "API and MCP flags matter more here than consumer packaging.",
    "Cross-check related framework or coding-agent pages when the job is building agents.",
  ],
  "ai-agents": [
    "Read the summary for the end-to-end job the product claims to run.",
    "Prefer listings with clear pricing and platform facts over vague “AI employee” copy.",
    "Compare two agents only when category or use overlap is real.",
  ],
  design: [
    "Separate logo, UI, and interior/visual generation jobs.",
    "Check export and API notes on the listing when design must enter a pipeline.",
    "Pricing is often credit-based — confirm the vendor page.",
  ],
};

function defaultHowToChoose(category: DirectoryCategory): string[] {
  const label = categoryTitle(category).toLowerCase();
  return [
    `Start from the job you need inside ${label}, not from brand familiarity.`,
    "Compare pricing models and starting price on file, then confirm on the vendor site.",
    "Use same-category compare pages when two listings look interchangeable.",
  ];
}

function pricingMix(listings: DirectoryListing[]) {
  const counts = new Map<string, number>();
  for (const listing of listings) {
    for (const model of listing.pricing) {
      counts.set(model, (counts.get(model) || 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([slug, count]) => `${pricingTitle(slug)}: ${count}`);
}

function sampleCompareLinks(listings: DirectoryListing[], limit = 4) {
  const substantial = listings.filter((item) => listingIsSubstantial(item));
  const pairs = new Map<string, { href: string; label: string }>();
  for (const listing of substantial) {
    for (const alt of listingAlternatives(listing, substantial, 2)) {
      const href = comparePath(listing.slug, alt.listing.slug);
      if (pairs.has(href)) continue;
      pairs.set(href, {
        href,
        label: `${listing.name} vs ${alt.listing.name}`,
      });
      if (pairs.size >= limit) return [...pairs.values()];
    }
  }
  return [...pairs.values()];
}

export function buildCategoryHub(
  categorySlug: string,
  listings: DirectoryListing[],
): CategoryHubModel {
  const category = categorySlug as DirectoryCategory;
  const summary = categorySummaries[category] ?? categoryPageTitle(categorySlug);
  const rich = listings.length >= CATEGORY_HUB_MIN_LISTINGS;
  const newest = listings
    .map((item) => item.lastVerified)
    .filter(Boolean)
    .sort()
    .at(-1);
  const mixLines = pricingMix(listings);
  const compareLinks = rich ? sampleCompareLinks(listings) : [];

  return {
    rich,
    lead: rich
      ? `${summary} This hub lists ${listings.length} directory ${listings.length === 1 ? "entry" : "entries"} with pricing and fit facts on file. It is not a scored ranking.`
      : summary,
    howToChooseHeading: `How to choose ${categoryPageTitle(categorySlug).toLowerCase()}`,
    howToChoose: HOW_TO_CHOOSE[category] ?? defaultHowToChoose(category),
    mixHeading: `What is on file in ${categoryPageTitle(categorySlug).toLowerCase()}`,
    mixLines: [
      `${listings.length} listing${listings.length === 1 ? "" : "s"} in this category.`,
      ...(mixLines.length ? [`Pricing models counted across listings: ${mixLines.join("; ")}.`] : []),
      newest ? `Newest last-verified date on file: ${formatDate(newest)}.` : "",
    ].filter(Boolean),
    comparesHeading: `Sample ${categoryPageTitle(categorySlug).toLowerCase()} comparisons`,
    compareLinks,
    listingCount: listings.length,
    newestVerified: newest ?? null,
  };
}
