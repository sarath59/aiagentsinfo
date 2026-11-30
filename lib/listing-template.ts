import type { DirectoryListing } from "@/lib/directory";
import {
  billingPeriodTitle,
  categoryTitle,
  pricingTitle,
  type DirectoryCategory,
} from "@/lib/directory-meta";
import {
  bestFitSummary,
  conciseText,
  firstSentence,
  LISTING_COMPARE_PEER_LIMIT,
  listingAlternatives,
  listingIsSubstantial,
  type ListingAlternative,
  type ProfileSection,
} from "@/lib/listing-scan";
import { comparePath } from "@/lib/listing-compare-path";
import {
  inferPlatforms,
  platformsLabel,
  type ListingPlatform,
} from "@/lib/listing-platforms";
import { listingFaqText, listingSupplement, type ListingFaq } from "@/lib/listing-supplements";
import { audiences } from "@/lib/site";
import { formatDate } from "@/lib/utils";

export type ListingTemplateFaq = {
  question: string;
  answer: string;
  sources: { href: string; label: string }[];
};

export type ListingTemplate = {
  name: string;
  categoryLabel: string;
  definition: string;
  definitionHeading: string;
  pricingHeading: string;
  featuresHeading: string;
  alternativesHeading: string;
  faqHeading: string;
  bestForHeading: string;
  factsHeading: string;
  bestFit: string;
  notFor: string;
  pricingLead: string;
  pricingDetail: string | null;
  pricingNote: string;
  isFree: boolean;
  freeAnswer: string;
  facts: { term: string; detail: string }[];
  faq: ListingTemplateFaq[];
  faqForJsonLd: { question: string; answer: string }[];
  alternatives: ListingAlternative[];
  jumpSections: ProfileSection[];
  substantial: boolean;
  metaDescription: string;
  pageTitle: string;
  compareLead: string | null;
  compareLinks: { href: string; label: string }[];
  platforms: ListingPlatform[];
  docsUrl: string | null;
  longTailLines: string[];
};

const CATEGORY_NOT_FOR: Partial<Record<DirectoryCategory, string>> = {
  "coding-agents":
    "Not a general chat assistant or a no-code workflow builder. Pick it when the job is writing or changing code in a repo.",
  "agent-frameworks":
    "Not a finished product for end users. Pick it when you are building or hosting agents yourself.",
  "ai-agents":
    "Not a generic LLM API. Pick it when you need an agent product that runs a job end to end.",
  video:
    "Not a full non-linear video editor. Pick it when the job is generating clips from prompts or images.",
  image: "Not a print design suite. Pick it when the job is generating or editing images with AI.",
  voice: "Not a full DAW. Pick it when the job is speech, voice agents, or audio generation.",
  chatbots: "Not a coding IDE. Pick it when the job is conversational UI or support chat.",
  productivity: "Not a vertical industry suite by itself. Pick it when the job is day-to-day work automation.",
  automation: "Not a full CRM or ERP. Pick it when the job is connecting tools and running workflows.",
  "developer-tools": "Not an end-user consumer app. Pick it when the job is building software.",
  "shopping-agents": "Not a general search engine. Pick it when the job is product find or buy flows.",
  "customer-support": "Not a full contact-center replacement by default. Pick it for AI support workflows.",
  seo: "Not a full content CMS. Pick it for search and answer-visibility work.",
  marketing: "Not a full ad-buying platform by default. Pick it for AI-assisted marketing jobs.",
  sales: "Not a full CRM replacement by default. Pick it for AI-assisted sales workflows.",
  research: "Not a peer-reviewed journal. Pick it for AI-assisted research and synthesis.",
  "data-analytics": "Not a full warehouse by itself. Pick it for AI-assisted analysis jobs.",
  ecommerce: "Not a full commerce platform replacement by default. Pick it for AI shopping or store jobs.",
  "no-code": "Not a traditional IDE. Pick it when builders want agents or automation without heavy code.",
};

function audienceLabels(listing: DirectoryListing) {
  return listing.audiences.flatMap((slug) => {
    const title = audiences.find((item) => item.slug === slug)?.title;
    return title ? [title] : [];
  });
}

/** Schema `isAccessibleForFree` — only when a true free plan is on file (not freemium alone). */
function isFreeListing(listing: DirectoryListing) {
  return listing.pricing.includes("free");
}

function pricingModelsLine(listing: DirectoryListing) {
  return listing.pricing.map((item) => pricingTitle(item)).join(", ");
}

function buildDefinition(listing: DirectoryListing, categoryLabel: string) {
  const summary = listing.summary.replace(/\s+/g, " ").trim();
  const lead = firstSentence(summary);
  const uses = listing.useCases.length ? ` Common uses listed here: ${listing.useCases.slice(0, 3).join(", ")}.` : "";
  const who = audienceLabels(listing);
  const audience = who.length ? ` Audience on this listing: ${who.slice(0, 3).join(", ")}.` : "";
  const opener = `${listing.name} is a ${categoryLabel.toLowerCase()} tool`;
  if (lead) {
    const rest = lead.toLowerCase().startsWith(listing.name.toLowerCase())
      ? lead.slice(listing.name.length).replace(/^[\s:,-]+/, "")
      : lead;
    const body = rest ? `${opener} that ${rest.charAt(0).toLowerCase()}${rest.slice(1)}` : `${opener}.`;
    return conciseText(`${body}${uses}${audience}`, 420);
  }
  return conciseText(`${opener} listed on AI Agents Info.${uses}${audience}`, 420);
}

function buildNotFor(listing: DirectoryListing) {
  if (listing.notFor?.trim()) return conciseText(listing.notFor, 280);
  return (
    CATEGORY_NOT_FOR[listing.category as DirectoryCategory] ??
    `Not every product in ${categoryTitle(listing.category)}. Use the facts and alternatives on this page to compare before you buy.`
  );
}

function buildBestFit(listing: DirectoryListing) {
  if (listing.bestFor?.trim()) return conciseText(listing.bestFor, 280);
  return bestFitSummary(listing);
}

function buildPricingLead(listing: DirectoryListing) {
  const models = pricingModelsLine(listing);
  if (listing.startingPrice) {
    const period = listing.billingPeriod ? ` (${billingPeriodTitle(listing.billingPeriod)})` : "";
    return `${listing.name} lists a starting price of ${listing.startingPrice}${period}. Pricing models on this listing: ${models}.`;
  }
  if (models) return `${listing.name} is listed as ${models} on AI Agents Info.`;
  return `Pricing for ${listing.name} is not printed on this listing yet.`;
}

function buildFreeAnswer(listing: DirectoryListing) {
  if (listing.pricing.includes("free")) {
    return `${listing.name} is listed with a free pricing model on this directory. Check the vendor site for current limits.`;
  }
  if (listing.pricing.includes("freemium")) {
    return `${listing.name} is listed as freemium: a free tier may exist beside paid plans. Confirm limits on the vendor pricing page.`;
  }
  if (listing.pricing.includes("open-source")) {
    return `${listing.name} is listed as open source. Hosting, support, or cloud add-ons may still cost money.`;
  }
  if (listing.pricing.includes("free-trial")) {
    return `${listing.name} is listed with a free trial. It is not marked as a permanent free product on this page.`;
  }
  return `${listing.name} is not marked free on this listing. See the pricing section for the models on file.`;
}

function categoryFaqExtras(listing: DirectoryListing, categoryLabel: string): ListingTemplateFaq[] {
  const name = listing.name;
  const extras: ListingTemplateFaq[] = [];
  if (listing.category === "coding-agents" || listing.category === "coding") {
    extras.push({
      question: `Is ${name} a coding agent?`,
      answer: `${name} is listed under ${categoryLabel} on AI Agents Info. That category is for tools that help write or change code with an agent loop, not only autocomplete.`,
      sources: [],
    });
  }
  if (listing.category === "agent-frameworks") {
    extras.push({
      question: `Is ${name} an agent framework?`,
      answer: `${name} is listed under agent frameworks and harnesses. Use it when you are assembling agents, tools, and evals rather than buying a finished end-user agent.`,
      sources: [],
    });
  }
  if (listing.category === "video" || listing.category === "image-video") {
    extras.push({
      question: `Can ${name} generate AI video?`,
      answer: `${name} is listed in the ${categoryLabel} category. Use the features and pricing on this page, then confirm current models on the vendor site.`,
      sources: [],
    });
  }
  if (listing.category === "shopping-agents") {
    extras.push({
      question: `Is ${name} a shopping agent?`,
      answer: `${name} is listed under shopping agents. That means the directory treats it as a product that helps find or buy, not a generic chat bot.`,
      sources: [],
    });
  }
  const platforms = inferPlatforms(listing);
  if (platforms.includes("mcp")) {
    extras.push({
      question: `Does ${name} support MCP?`,
      answer: `${name} is marked with MCP on this listing (maker fields or copy that names MCP). Confirm the current server/tools list on the vendor docs.`,
      sources: listing.docsUrl ? [{ href: listing.docsUrl, label: "Docs" }] : [],
    });
  }
  if (platforms.includes("api")) {
    extras.push({
      question: `Does ${name} have an API?`,
      answer: `${name} is marked with an API on this listing. Use the docs or website to confirm auth, rate limits, and endpoints.`,
      sources: listing.docsUrl
        ? [{ href: listing.docsUrl, label: "Docs" }]
        : listing.website
          ? [{ href: listing.website, label: `${name} website` }]
          : [],
    });
  }
  return extras;
}

function baseFaq(listing: DirectoryListing, categoryLabel: string, alternatives: ListingAlternative[]): ListingTemplateFaq[] {
  const name = listing.name;
  const website = listing.website;
  const sources = website ? [{ href: website, label: `${name} website` }] : [];
  const altNames = alternatives
    .slice(0, 3)
    .map((item) => item.listing.name)
    .join(", ");

  const items: ListingTemplateFaq[] = [
    {
      question: `What is ${name}?`,
      answer: buildDefinition(listing, categoryLabel),
      sources,
    },
    {
      question: `How much does ${name} cost?`,
      answer: [
        buildPricingLead(listing),
        listing.pricingSummary.trim() ? conciseText(listing.pricingSummary, 220) : null,
        listing.pricingPageUrl ? `Vendor pricing page: ${listing.pricingPageUrl}.` : null,
      ]
        .filter(Boolean)
        .join(" "),
      sources: listing.pricingPageUrl
        ? [...sources, { href: listing.pricingPageUrl, label: "Pricing page" }]
        : sources,
    },
    {
      question: `Is ${name} free?`,
      answer: buildFreeAnswer(listing),
      sources,
    },
    {
      question: `Who is ${name} for?`,
      answer: bestFitSummary(listing),
      sources: [],
    },
    {
      question: `What are the best ${name} alternatives?`,
      answer: altNames
        ? `On this directory, related listings include ${altNames}. Alternatives share a category, use, or tag — not a paid rank.`
        : `No close alternatives are linked on this page yet. Browse the ${categoryLabel} category for other listings.`,
      sources: [],
    },
    {
      question: `What does ${name} do?`,
      answer: listing.features.length
        ? `${name} lists these features on AI Agents Info: ${listing.features.slice(0, 6).join("; ")}.`
        : conciseText(listing.summary, 280),
      sources: sources,
    },
    {
      question: `Where can I try ${name}?`,
      answer: website
        ? `The official site listed here is ${website}. Open it for signup, docs, and current pricing.`
        : `No official website is on file for ${name} on this listing.`,
      sources,
    },
  ];

  return [...items, ...categoryFaqExtras(listing, categoryLabel)];
}

function mergeFaq(generated: ListingTemplateFaq[], editorial: ListingFaq[] | undefined): ListingTemplateFaq[] {
  if (!editorial?.length) return generated;
  const byQuestion = new Map<string, ListingTemplateFaq>();
  for (const item of generated) byQuestion.set(item.question.toLowerCase(), item);
  for (const item of editorial) {
    byQuestion.set(item.question.toLowerCase(), {
      question: item.question,
      answer: item.answer,
      sources: item.sources,
    });
  }
  // Editorial first (desk-checked), then remaining generated that were not overridden by exact question match
  const editorialKeys = new Set(editorial.map((item) => item.question.toLowerCase()));
  const rest = generated.filter((item) => !editorialKeys.has(item.question.toLowerCase()));
  return [
    ...editorial.map((item) => ({
      question: item.question,
      answer: item.answer,
      sources: item.sources,
    })),
    ...rest,
  ];
}

function buildFacts(
  listing: DirectoryListing,
  submitted: string,
  checked: string,
  siteChecked: boolean,
  platforms: ListingPlatform[],
): { term: string; detail: string }[] {
  const rows: { term: string; detail: string }[] = [
    { term: "Category", detail: categoryTitle(listing.category) },
    { term: "Pricing models", detail: pricingModelsLine(listing) },
    { term: "Listing status", detail: listing.communitySubmitted ? "Community submitted" : "Editorial" },
  ];
  if (listing.sponsored) rows.push({ term: "Placement", detail: "Sponsored (labeled)" });
  if (listing.startingPrice) rows.push({ term: "Starting price", detail: listing.startingPrice });
  if (listing.billingPeriod) rows.push({ term: "Billing period", detail: billingPeriodTitle(listing.billingPeriod) });
  if (platforms.length) rows.push({ term: "Platforms", detail: platformsLabel(platforms) });
  if (listing.docsUrl) rows.push({ term: "Docs", detail: listing.docsUrl });
  if (listing.vendor) rows.push({ term: "Vendor", detail: listing.vendor });
  if (listing.communitySubmitted && submitted) rows.push({ term: "Submitted", detail: submitted });
  if (checked) rows.push({ term: "Last verified", detail: checked });
  if (siteChecked && checked) rows.push({ term: "Site checked", detail: checked });
  if (listing.useCases.length) rows.push({ term: "Use cases", detail: listing.useCases.join(", ") });
  const who = audienceLabels(listing);
  if (who.length) rows.push({ term: "Audience", detail: who.join(", ") });
  if (listing.website) rows.push({ term: "Official website", detail: listing.website });
  return rows.filter((row) => row.detail.trim());
}

function jumpSections(input: {
  hasFeatures: boolean;
  hasPricing: boolean;
  hasFaq: boolean;
  hasAlternatives: boolean;
  hasRelated: boolean;
  hasResearch: boolean;
  hasSocial: boolean;
}): ProfileSection[] {
  const sections: ProfileSection[] = [
    { id: "overview", label: "Overview" },
    { id: "what-is", label: "What it is" },
    { id: "quick-facts", label: "Quick facts" },
    { id: "best-for", label: "Best for" },
  ];
  if (input.hasFeatures) sections.push({ id: "features", label: "Features" });
  if (input.hasPricing) sections.push({ id: "pricing", label: "Pricing" });
  if (input.hasFaq) sections.push({ id: "faq", label: "FAQ" });
  if (input.hasAlternatives) sections.push({ id: "alternatives", label: "Alternatives" });
  if (input.hasRelated) sections.push({ id: "related-tools", label: "Related" });
  if (input.hasResearch) sections.push({ id: "reports", label: "Research" });
  if (input.hasSocial) sections.push({ id: "social", label: "Links" });
  return sections;
}

/** One template model for every directory tool page — current and future. */
export function buildListingTemplate(
  listing: DirectoryListing,
  all: DirectoryListing[],
): ListingTemplate {
  const supplement = listingSupplement(listing.slug);
  const categoryLabel = categoryTitle(listing.category);
  // More peers for the alternatives list; compare URLs stay capped at LISTING_COMPARE_PEER_LIMIT.
  const alternatives = listingAlternatives(listing, all, Math.max(4, LISTING_COMPARE_PEER_LIMIT));
  const substantial = listingIsSubstantial(listing);
  const verifiedOn = supplement?.checkedOn ?? listing.lastVerified;
  const submittedLabel = formatDate(listing.lastVerified);
  const checked = formatDate(verifiedOn);
  const generatedFaq = baseFaq(listing, categoryLabel, alternatives);
  const faq = mergeFaq(generatedFaq, supplement?.faq);
  const definition = buildDefinition(listing, categoryLabel);
  const pricingLead = buildPricingLead(listing);
  const pricingDetail = listing.pricingSummary.trim() ? listing.pricingSummary.trim() : null;
  const longTailLines = [
    `What is ${listing.name}?`,
    `How much does ${listing.name} cost?`,
    `Is ${listing.name} free?`,
    `${listing.name} alternatives`,
    `${listing.name} pricing`,
    `Best ${categoryLabel.toLowerCase()} tools like ${listing.name}`,
    `Who is ${listing.name} for?`,
  ];
  const platforms = inferPlatforms(listing);
  const pageTitle = conciseText(`${listing.name}: what it is, pricing, and alternatives`, 60);
  const compareLinks = alternatives.slice(0, LISTING_COMPARE_PEER_LIMIT).map((item) => ({
    href: comparePath(listing.slug, item.listing.slug),
    label: `${listing.name} vs ${item.listing.name}`,
  }));
  const compareLead = compareLinks.length
    ? `${listing.name} vs ${alternatives
        .slice(0, LISTING_COMPARE_PEER_LIMIT)
        .map((item) => item.listing.name)
        .join(", ")} — same-category or overlapping-use listings on this directory, not a paid rank.`
    : null;

  return {
    name: listing.name,
    categoryLabel,
    definition,
    definitionHeading: `What is ${listing.name}?`,
    pricingHeading: `How much does ${listing.name} cost?`,
    featuresHeading: `${listing.name} features`,
    alternativesHeading: `${listing.name} alternatives`,
    faqHeading: `${listing.name} FAQ`,
    bestForHeading: `Who is ${listing.name} for?`,
    factsHeading: `${listing.name} quick facts`,
    bestFit: buildBestFit(listing),
    notFor: buildNotFor(listing),
    pricingLead,
    pricingDetail,
    pricingNote:
      supplement?.pricingNote ??
      (listing.communitySubmitted
        ? `Maker-submitted pricing, filed ${submittedLabel}. This desk has not rechecked it.`
        : `Vendor pricing checked ${checked}.`),
    isFree: isFreeListing(listing),
    freeAnswer: buildFreeAnswer(listing),
    facts: buildFacts(listing, submittedLabel, checked, Boolean(supplement), platforms),
    faq,
    faqForJsonLd: faq.map((item) => ({
      question: item.question,
      answer: listingFaqText(item),
    })),
    alternatives,
    jumpSections: jumpSections({
      hasFeatures: listing.features.length > 0,
      hasPricing: Boolean(listing.pricingSummary.trim() || listing.pricing.length || listing.startingPrice),
      hasFaq: faq.length > 0,
      hasAlternatives: alternatives.length > 0,
      hasRelated: Boolean(supplement?.relatedSlugs?.length),
      hasResearch: false, // filled by profile after reading loads
      hasSocial: false,
    }),
    substantial,
    metaDescription: conciseText(
      `${definition} ${pricingLead} Compare ${listing.name} alternatives and FAQ on AI Agents Info.`,
      158,
    ),
    pageTitle,
    compareLead,
    compareLinks,
    platforms,
    docsUrl: listing.docsUrl?.trim() || null,
    longTailLines,
  };
}

export function withTemplateNav(
  template: ListingTemplate,
  extra: { hasResearch: boolean; hasSocial: boolean; hasRelated: boolean },
): ListingTemplate {
  return {
    ...template,
    jumpSections: jumpSections({
      hasFeatures: template.jumpSections.some((item) => item.id === "features"),
      hasPricing: template.jumpSections.some((item) => item.id === "pricing"),
      hasFaq: template.jumpSections.some((item) => item.id === "faq"),
      hasAlternatives: template.jumpSections.some((item) => item.id === "alternatives"),
      hasRelated: extra.hasRelated,
      hasResearch: extra.hasResearch,
      hasSocial: extra.hasSocial,
    }),
  };
}
