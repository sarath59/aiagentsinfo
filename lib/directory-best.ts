import type { ComparisonPage, ComparisonRow } from "@/lib/comparisons";
import { consumerColumns } from "@/lib/consumer-comparisons";
import type { DirectoryListing } from "@/lib/directory";
import {
  categoryPageTitle,
  categorySummaries,
  pricingTitle,
  type DirectoryCategory,
} from "@/lib/directory-meta";
import { inferPlatforms, platformTitle } from "@/lib/listing-platforms";
import { conciseText, listingIsSubstantial } from "@/lib/listing-scan";
import { USE_CASE_HUBS } from "@/lib/use-cases";

export type DirectoryBestSpec = {
  slug: string;
  category: DirectoryCategory;
  title: string;
  heading: string;
  jobLabel: string;
  minListings: number;
};

/** Job-shaped best-of pages built from directory facts (not lab scores). */
export const DIRECTORY_BEST_SPECS: DirectoryBestSpec[] = [
  {
    slug: "ai-video-tools",
    category: "video",
    title: "Best AI video tools",
    heading: "Best AI video tools in 2026",
    jobLabel: "video generation and editing",
    minListings: 4,
  },
  {
    slug: "ai-voice-tools",
    category: "voice",
    title: "Best AI voice tools",
    heading: "Best AI voice tools in 2026",
    jobLabel: "speech and voice agents",
    minListings: 4,
  },
  {
    slug: "ai-marketing-tools",
    category: "marketing",
    title: "Best AI marketing tools",
    heading: "Best AI marketing tools in 2026",
    jobLabel: "marketing and campaigns",
    minListings: 4,
  },
  {
    slug: "ai-seo-tools",
    category: "seo",
    title: "Best AI SEO tools",
    heading: "Best AI SEO tools in 2026",
    jobLabel: "SEO research and content",
    minListings: 4,
  },
  {
    slug: "ai-sales-tools",
    category: "sales",
    title: "Best AI sales tools",
    heading: "Best AI sales tools in 2026",
    jobLabel: "sales and outreach",
    minListings: 3,
  },
  {
    slug: "ai-customer-support-tools",
    category: "customer-support",
    title: "Best AI customer support tools",
    heading: "Best AI customer support tools in 2026",
    jobLabel: "customer support",
    minListings: 3,
  },
  {
    slug: "ai-social-media-tools",
    category: "social-media",
    title: "Best AI social media tools",
    heading: "Best AI social media tools in 2026",
    jobLabel: "social publishing and engagement",
    minListings: 4,
  },
  {
    slug: "ai-image-and-video-tools",
    category: "image-video",
    title: "Best AI image and video tools",
    heading: "Best AI image and video tools in 2026",
    jobLabel: "image and video generation",
    minListings: 4,
  },
];

export function directoryBestSpec(slug: string) {
  return DIRECTORY_BEST_SPECS.find((item) => item.slug === slug) ?? null;
}

export function directoryBestSpecsForCategory(category: string) {
  return DIRECTORY_BEST_SPECS.filter((item) => item.category === category);
}

function pricingCell(listing: DirectoryListing) {
  if (listing.startingPrice?.trim()) return listing.startingPrice.trim();
  if (listing.pricing.length) return listing.pricing.map((item) => pricingTitle(item)).join(", ");
  return conciseText(listing.pricingSummary || "See listing", 80);
}

function licenseCell(listing: DirectoryListing) {
  if (listing.pricing.includes("open-source")) return "Open source (as listed)";
  return "Not stated as open source on this directory";
}

function platformCell(listing: DirectoryListing) {
  const platforms = inferPlatforms(listing);
  if (platforms.length) return platforms.map((slug) => platformTitle(slug)).join(", ");
  return "See listing";
}

function fitCell(listing: DirectoryListing) {
  if (listing.bestFor?.trim()) return conciseText(listing.bestFor, 100);
  return conciseText(listing.summary, 100);
}

function rowFromListing(listing: DirectoryListing, sourceId: number, jobLabel: string): ComparisonRow {
  return {
    id: listing.slug,
    name: listing.name,
    vendor: listing.vendor,
    listingSlug: listing.slug,
    website: listing.website,
    license: licenseCell(listing),
    pricing: pricingCell(listing),
    platform: platformCell(listing),
    bestFor: fitCell(listing),
    job: jobLabel,
    sourceIds: [sourceId],
  };
}

export function buildDirectoryBestPage(
  spec: DirectoryBestSpec,
  all: DirectoryListing[],
): ComparisonPage | null {
  const inCategory = all
    .filter((item) => item.category === spec.category && listingIsSubstantial(item))
    .sort((a, b) => a.name.localeCompare(b.name));
  if (inCategory.length < spec.minListings) return null;

  const rows = inCategory.map((listing, index) => rowFromListing(listing, index + 1, spec.jobLabel));
  const sources = inCategory.map((listing) => ({
    title: `${listing.name} listing / official site`,
    url: listing.website || `https://www.aiagentsinfo.com/directory/${listing.slug}`,
  }));
  const categoryLabel = categoryPageTitle(spec.category);
  const summaryLine = categorySummaries[spec.category];
  const newest = inCategory.map((item) => item.lastVerified).sort().at(-1) ?? "2026-11-30";
  const path = `/best/${spec.slug}`;
  const count = inCategory.length;

  return {
    slug: spec.slug,
    path,
    title: spec.title,
    heading: spec.heading,
    metaTitle: `${spec.title}: ${count} compared (directory)`,
    metaDescription: conciseText(
      `There is no single best tool for ${spec.jobLabel}. This table lists ${count} ${categoryLabel.toLowerCase()} from the AI Agents Info directory on pricing, platform, and fit — not a lab score.`,
      158,
    ),
    description: `There is no single best product for ${spec.jobLabel}. This page lists ${count} substantial ${categoryLabel.toLowerCase()} listings from the directory. ${summaryLine} Cells are pricing, platform, and fit facts on file — not a quality ranking or paid placement.`,
    summary: `Directory comparison of ${count} ${categoryLabel.toLowerCase()} on pricing, platform, and fit. Not a scored ranking.`,
    question: `Which AI tools are listed for ${spec.jobLabel}?`,
    tableHeading: `How do directory ${categoryLabel.toLowerCase()} compare on price and platform?`,
    tableLead: `The table lists ${count} substantial listings in ${categoryLabel.toLowerCase()}. Every cell comes from the directory row (pricing, platforms, fit). Last listing verification dates are on each tool page.`,
    tableCaption: `${spec.title} — directory facts for Best for, licence flag, pricing, and platform`,
    bestForHeading: `Which listing fits which ${spec.jobLabel} job?`,
    bestForLead:
      "Use the Best for column and the linked directory pages. This table does not pick a single winner.",
    methodHeading: "How was this directory comparison built?",
    methodLead:
      "Rows are substantial, indexable directory listings in this category. Pricing and platform cells are copied from those listings. Official sites are linked as sources. The desk did not invent benchmark scores for this page.",
    faqHeading: `What else do people ask about ${categoryLabel.toLowerCase()}?`,
    faqLead: "Short answers grounded in how this directory table was built.",
    applicationCategory: "BusinessApplication",
    kind: "consumer",
    columns: consumerColumns,
    topics: [],
    categories: [spec.category],
    takeaways: [
      `This page compares ${count} directory listings for ${spec.jobLabel}, not a lab bake-off.`,
      "Pricing cells point at what is on file; confirm current prices on the vendor site.",
      `Browse the full category at /directory/category/${spec.category} for every listing, including thinner rows.`,
    ],
    picks: inCategory.slice(0, 3).map((listing) => ({
      title: listing.name,
      body: fitCell(listing),
      href: `/directory/${listing.slug}`,
    })),
    rows,
    sources,
    faq: [
      {
        question: `Is there a single best tool for ${spec.jobLabel}?`,
        answer: `No. This page lists ${count} directory rows so you can compare pricing, platform, and fit facts. It does not publish a quality score.`,
      },
      {
        question: "Where do the prices come from?",
        answer:
          "From each listing’s starting price or pricing summary on AI Agents Info. Confirm the vendor pricing page before you buy — list prices change.",
      },
      {
        question: "Why are some products missing?",
        answer: `Only substantial listings in ${categoryLabel.toLowerCase()} are included. Thinner or non-indexable community rows stay on the category page until they qualify.`,
      },
      {
        question: "Is this a paid ranking?",
        answer:
          "No. Payment does not buy a row. Sponsored labels on individual listings are separate from this table.",
      },
    ],
    related: [
      {
        href: `/directory/category/${spec.category}`,
        title: categoryLabel,
        description: `All directory listings in ${categoryLabel.toLowerCase()}.`,
        kicker: "Category",
      },
      ...USE_CASE_HUBS.filter((hub) => hub.categories.includes(spec.category)).map((hub) => ({
        href: `/use-cases/${hub.slug}`,
        title: hub.title,
        description: hub.summary,
        kicker: "Use case",
      })),
      {
        href: "/best",
        title: "Best AI agents",
        description: "Hub for sourced and directory comparison tables.",
        kicker: "Hub",
      },
    ],
    verifiedOn: newest,
    cellsNote: "Cells are directory facts (pricing, platform, fit), not a quality score.",
    methodNote:
      "Built from substantial directory listings in this category. Official websites are linked as sources.",
  };
}

export function buildAllDirectoryBestPages(all: DirectoryListing[]) {
  return DIRECTORY_BEST_SPECS.map((spec) => buildDirectoryBestPage(spec, all)).filter(
    (page): page is ComparisonPage => Boolean(page),
  );
}
