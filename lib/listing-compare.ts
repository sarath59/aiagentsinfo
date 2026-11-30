import type { DirectoryListing } from "@/lib/directory";
import { categoryTitle, pricingTitle } from "@/lib/directory-meta";
import {
  comparePairSlug,
  comparePath,
  parseCompareSlug,
} from "@/lib/listing-compare-path";
import { platformTitle } from "@/lib/listing-platforms";
import {
  alternativeReason,
  conciseText,
  LISTING_COMPARE_PEER_LIMIT,
  listingAlternatives,
  listingIsSubstantial,
  listingPeerOverlap,
} from "@/lib/listing-scan";
import { directoryBestSpecsForCategory } from "@/lib/directory-best";
import { audiences } from "@/lib/site";
import { buildListingTemplate, type ListingTemplate } from "@/lib/listing-template";
import { useCaseHubsForListing } from "@/lib/use-cases";

export type ComparePair = {
  slug: string;
  left: DirectoryListing;
  right: DirectoryListing;
};

export type CompareFaq = { question: string; answer: string };

export type CompareSection = { id: string; label: string };

export type ComparePageModel = {
  title: string;
  summary: string;
  h1: string;
  lede: string;
  whyCompared: string;
  whyHeading: string;
  overviewHeading: string;
  overviews: {
    name: string;
    slug: string;
    definition: string;
    pricingLead: string;
  }[];
  differencesHeading: string;
  differences: string[];
  tableHeading: string;
  rows: { term: string; left: string; right: string }[];
  chooseHeading: string;
  chooseLeft: string;
  chooseRight: string;
  featuresHeading: string | null;
  featuresLeft: string[];
  featuresRight: string[];
  faqHeading: string;
  faqs: CompareFaq[];
  footerHeading: string;
  hubLinks: { href: string; label: string }[];
  leftT: ListingTemplate;
  rightT: ListingTemplate;
  sections: CompareSection[];
};

export { comparePairSlug, comparePath, parseCompareSlug, LISTING_COMPARE_PEER_LIMIT };

/**
 * Build unique compare pairs from directory alternatives.
 * Cap per listing keeps SSG bounded while covering long-tail "X vs Y" queries.
 */
export function compareStaticParams(
  listings: DirectoryListing[],
  perListing = LISTING_COMPARE_PEER_LIMIT,
): { slug: string }[] {
  const pool = listings.filter((item) => listingIsSubstantial(item));
  const bySlug = new Map(pool.map((item) => [item.slug, item]));
  const pairs = new Set<string>();
  for (const listing of pool) {
    const alts = listingAlternatives(listing, pool, perListing);
    for (const alt of alts) {
      if (!bySlug.has(alt.listing.slug)) continue;
      pairs.add(comparePairSlug(listing.slug, alt.listing.slug));
    }
  }
  return [...pairs].sort().map((slug) => ({ slug }));
}

export function resolveComparePair(
  slug: string,
  listings: DirectoryListing[],
): ComparePair | null {
  const parsed = parseCompareSlug(slug);
  if (!parsed) return null;
  const canonical = comparePairSlug(parsed.left, parsed.right);
  if (canonical !== slug) return null;
  const left = listings.find((item) => item.slug === parsed.left);
  const right = listings.find((item) => item.slug === parsed.right);
  if (!left || !right) return null;
  return { slug, left, right };
}

function audienceLabels(listing: DirectoryListing) {
  return listing.audiences
    .flatMap((slug) => {
      const title = audiences.find((item) => item.slug === slug)?.title;
      return title ? [title] : [];
    })
    .join(", ");
}

function platformsLine(template: ListingTemplate) {
  if (!template.platforms.length) return "Not listed";
  return template.platforms.map((slug) => platformTitle(slug)).join(", ");
}

function pricingModelsLine(listing: DirectoryListing) {
  return listing.pricing.map((item) => pricingTitle(item)).join(", ") || "Not listed";
}

function buildWhyCompared(left: DirectoryListing, right: DirectoryListing) {
  const overlap = listingPeerOverlap(left, right);
  const reason = alternativeReason({ other: right, ...overlap });
  const sharedUses = overlap.uses.length
    ? ` Both are listed for ${overlap.uses.join(", ")}.`
    : "";
  const categoryNote = overlap.sameCategory
    ? ` Both sit in ${categoryTitle(left.category)} on this directory.`
    : ` ${left.name} is filed under ${categoryTitle(left.category)}; ${right.name} under ${categoryTitle(right.category)}.`;
  return `${left.name} and ${right.name} are compared because ${reason.replace(/\.$/, "")}.${categoryNote}${sharedUses} This is a fact sheet from the directory listings — not a paid ranking or lab score.`;
}

function buildDifferences(
  left: DirectoryListing,
  right: DirectoryListing,
  leftT: ListingTemplate,
  rightT: ListingTemplate,
) {
  const diffs: string[] = [];
  if (left.category !== right.category) {
    diffs.push(
      `Category: ${left.name} is ${leftT.categoryLabel}; ${right.name} is ${rightT.categoryLabel}.`,
    );
  }
  const leftPricing = pricingModelsLine(left);
  const rightPricing = pricingModelsLine(right);
  if (leftPricing !== rightPricing) {
    diffs.push(`Pricing models on file: ${left.name} — ${leftPricing}; ${right.name} — ${rightPricing}.`);
  }
  const leftStart = left.startingPrice?.trim() || "Not listed";
  const rightStart = right.startingPrice?.trim() || "Not listed";
  if (leftStart !== rightStart) {
    diffs.push(`Starting price on file: ${left.name} ${leftStart}; ${right.name} ${rightStart}.`);
  }
  if (leftT.isFree !== rightT.isFree) {
    diffs.push(
      leftT.isFree
        ? `${left.name} is marked free or freemium on file; ${right.name} is not.`
        : `${right.name} is marked free or freemium on file; ${left.name} is not.`,
    );
  }
  const leftPlat = platformsLine(leftT);
  const rightPlat = platformsLine(rightT);
  if (leftPlat !== rightPlat) {
    diffs.push(`Platforms on file: ${left.name} — ${leftPlat}; ${right.name} — ${rightPlat}.`);
  }
  if (leftT.bestFit !== rightT.bestFit) {
    diffs.push(`Fit: ${left.name} — ${leftT.bestFit} ${right.name} — ${rightT.bestFit}`);
  }
  if (leftT.notFor !== rightT.notFor) {
    diffs.push(`Skip when: ${left.name} — ${leftT.notFor} ${right.name} — ${rightT.notFor}`);
  }
  return diffs;
}

function buildChooseCopy(name: string, template: ListingTemplate, listing: DirectoryListing) {
  const uses = listing.useCases.length
    ? ` Listed uses include ${listing.useCases.slice(0, 4).join(", ")}.`
    : "";
  const audience = audienceLabels(listing);
  const audienceLine = audience ? ` Audience on file: ${audience}.` : "";
  return `Choose ${name} when ${template.bestFit}${uses}${audienceLine} Skip it when ${template.notFor}`;
}

function buildCompareFaqs(
  left: DirectoryListing,
  right: DirectoryListing,
  leftT: ListingTemplate,
  rightT: ListingTemplate,
  differences: string[],
): CompareFaq[] {
  const diffLead =
    differences[0] ??
    `${left.name} is listed as ${leftT.categoryLabel}. ${right.name} is listed as ${rightT.categoryLabel}.`;
  const faqs: CompareFaq[] = [
    {
      question: `What is the difference between ${left.name} and ${right.name}?`,
      answer: `${diffLead} ${leftT.definition} ${rightT.definition}`,
    },
    {
      question: `Which is cheaper, ${left.name} or ${right.name}?`,
      answer: `${leftT.pricingLead} ${rightT.pricingLead} Starting prices on file: ${left.name} ${left.startingPrice?.trim() || "not listed"}; ${right.name} ${right.startingPrice?.trim() || "not listed"}. Confirm current prices on each vendor site — this page does not invent a winner.`,
    },
    {
      question: `Is ${left.name} or ${right.name} free?`,
      answer: `${leftT.freeAnswer} ${rightT.freeAnswer}`,
    },
    {
      question: `Who should pick ${left.name} vs ${right.name}?`,
      answer: `${left.name}: ${leftT.bestFit} Skip ${left.name} when ${leftT.notFor} ${right.name}: ${rightT.bestFit} Skip ${right.name} when ${rightT.notFor}`,
    },
  ];

  if (leftT.platforms.length || rightT.platforms.length) {
    faqs.push({
      question: `Do ${left.name} and ${right.name} offer API, CLI, or MCP?`,
      answer: `${left.name} platforms on file: ${platformsLine(leftT)}. ${right.name} platforms on file: ${platformsLine(rightT)}. Empty cells mean the directory has not recorded that surface yet.`,
    });
  }

  faqs.push({
    question: `When should I look past both ${left.name} and ${right.name}?`,
    answer: `Look elsewhere if neither fit note matches your job: ${left.name} is not for “${leftT.notFor}”; ${right.name} is not for “${rightT.notFor}”. Browse the ${leftT.categoryLabel} and ${rightT.categoryLabel} category pages for more listings.`,
  });

  return faqs;
}

export function buildComparePage(
  left: DirectoryListing,
  right: DirectoryListing,
  all: DirectoryListing[],
): ComparePageModel {
  const leftT = buildListingTemplate(left, all);
  const rightT = buildListingTemplate(right, all);
  const title = `${left.name} vs ${right.name}`;
  const whyCompared = buildWhyCompared(left, right);
  const differences = buildDifferences(left, right, leftT, rightT);
  const contrast =
    differences[0] ||
    `${leftT.categoryLabel} tools with pricing and fit facts on file.`;
  const summary = conciseText(
    `${left.name} vs ${right.name}: ${contrast} Directory comparison — not a paid rank.`,
    158,
  );

  const leftAud = audienceLabels(left) || "Not listed";
  const rightAud = audienceLabels(right) || "Not listed";

  const rows: { term: string; left: string; right: string }[] = [
    { term: "Category", left: leftT.categoryLabel, right: rightT.categoryLabel },
    {
      term: "Pricing models",
      left: pricingModelsLine(left),
      right: pricingModelsLine(right),
    },
    {
      term: "Starting price",
      left: left.startingPrice?.trim() || "Not listed",
      right: right.startingPrice?.trim() || "Not listed",
    },
    {
      term: "Platforms",
      left: platformsLine(leftT),
      right: platformsLine(rightT),
    },
    { term: "Best fit", left: leftT.bestFit, right: rightT.bestFit },
    { term: "Not for", left: leftT.notFor, right: rightT.notFor },
    {
      term: "Free plan on file",
      left: leftT.isFree ? "Yes" : "No / not marked free",
      right: rightT.isFree ? "Yes" : "No / not marked free",
    },
    { term: "Audience", left: leftAud, right: rightAud },
    {
      term: "Docs",
      left: leftT.docsUrl || "Not listed",
      right: rightT.docsUrl || "Not listed",
    },
    {
      term: "Official site",
      left: left.website || "Not listed",
      right: right.website || "Not listed",
    },
  ];
  if (left.features.length || right.features.length) {
    rows.push({
      term: "Sample features",
      left: left.features.slice(0, 4).join("; ") || "Not listed",
      right: right.features.slice(0, 4).join("; ") || "Not listed",
    });
  }

  const featuresLeft = left.features.slice(0, 4);
  const featuresRight = right.features.slice(0, 4);
  const hasFeatures = featuresLeft.length > 0 || featuresRight.length > 0;
  const faqs = buildCompareFaqs(left, right, leftT, rightT, differences);

  const sections: CompareSection[] = [
    { id: "why", label: "Why compared" },
    { id: "overview", label: "Overview" },
  ];
  if (differences.length) sections.push({ id: "differences", label: "Differences" });
  sections.push({ id: "table", label: "At a glance" });
  sections.push({ id: "choose", label: "Who should choose" });
  if (hasFeatures) sections.push({ id: "features", label: "Features" });
  sections.push({ id: "faq", label: "FAQ" });

  const hubLinks = compareHubLinks(left, right, all);

  return {
    title,
    summary,
    h1: `${left.name} vs ${right.name}`,
    lede: `${left.name} vs ${right.name} — side-by-side facts from the AI Agents Info directory: category, pricing, platforms, fit, and FAQ. Not a paid ranking.`,
    whyCompared,
    whyHeading: `Why compare ${left.name} and ${right.name}?`,
    overviewHeading: `${left.name} and ${right.name} overview`,
    overviews: [
      {
        name: left.name,
        slug: left.slug,
        definition: leftT.definition,
        pricingLead: leftT.pricingLead,
      },
      {
        name: right.name,
        slug: right.slug,
        definition: rightT.definition,
        pricingLead: rightT.pricingLead,
      },
    ],
    differencesHeading: `Key differences: ${left.name} vs ${right.name}`,
    differences,
    tableHeading: `${left.name} vs ${right.name} at a glance`,
    rows,
    chooseHeading: `Who should choose ${left.name} vs ${right.name}?`,
    chooseLeft: buildChooseCopy(left.name, leftT, left),
    chooseRight: buildChooseCopy(right.name, rightT, right),
    featuresHeading: hasFeatures ? `${left.name} vs ${right.name} features on file` : null,
    featuresLeft,
    featuresRight,
    faqHeading: `${left.name} vs ${right.name} FAQ`,
    faqs,
    footerHeading: "Read the full listings",
    hubLinks,
    leftT,
    rightT,
    sections,
  };
}

function compareHubLinks(left: DirectoryListing, right: DirectoryListing, all: DirectoryListing[]) {
  const links = new Map<string, { href: string; label: string }>();
  links.set("/directory", { href: "/directory", label: "AI agent directory" });
  for (const listing of [left, right]) {
    links.set(`/directory/category/${listing.category}`, {
      href: `/directory/category/${listing.category}`,
      label: categoryTitle(listing.category),
    });
    for (const hub of useCaseHubsForListing(listing, all)) {
      links.set(`/use-cases/${hub.slug}`, { href: `/use-cases/${hub.slug}`, label: hub.title });
    }
    for (const spec of directoryBestSpecsForCategory(listing.category)) {
      links.set(`/best/${spec.slug}`, { href: `/best/${spec.slug}`, label: spec.title });
    }
  }
  return [...links.values()];
}
