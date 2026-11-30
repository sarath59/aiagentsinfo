export const listingPlatforms = [
  { slug: "web", title: "Web app" },
  { slug: "api", title: "API" },
  { slug: "cli", title: "CLI" },
  { slug: "mcp", title: "MCP server / tools" },
  { slug: "self-hosted", title: "Self-hosted" },
] as const;

export type ListingPlatform = (typeof listingPlatforms)[number]["slug"];

const PLATFORM_SET = new Set<string>(listingPlatforms.map((item) => item.slug));

export function platformTitle(slug: string) {
  return listingPlatforms.find((item) => item.slug === slug)?.title ?? slug;
}

export function canonicalPlatforms(input: unknown): ListingPlatform[] {
  const raw = Array.isArray(input)
    ? input
    : typeof input === "string"
      ? input.split(/[,|\s]+/)
      : [];
  const out: ListingPlatform[] = [];
  const seen = new Set<string>();
  for (const value of raw) {
    const slug = String(value || "")
      .trim()
      .toLowerCase()
      .replace(/_/g, "-");
    const mapped =
      slug === "selfhost" || slug === "self-host" || slug === "selfhosted"
        ? "self-hosted"
        : slug === "mcp-server"
          ? "mcp"
          : slug;
    if (!PLATFORM_SET.has(mapped) || seen.has(mapped)) continue;
    seen.add(mapped);
    out.push(mapped as ListingPlatform);
  }
  return out;
}

export function platformsLabel(slugs: ListingPlatform[]) {
  return slugs.map((slug) => platformTitle(slug)).join(", ");
}

/** Prefer explicit platform flags; otherwise infer from listing copy. */
export function inferPlatforms(listing: {
  website?: string;
  summary?: string;
  pricingSummary?: string;
  features?: string[];
  tags?: string[];
  docsUrl?: string;
  platforms?: string[];
  socials?: { github?: string };
}): ListingPlatform[] {
  const explicit = canonicalPlatforms(listing.platforms);
  const found = new Set<ListingPlatform>(explicit);
  const blob = [
    listing.summary || "",
    listing.pricingSummary || "",
    (listing.features || []).join(" "),
    (listing.tags || []).join(" "),
    listing.docsUrl || "",
  ]
    .join(" ")
    .toLowerCase();
  if (listing.website) found.add("web");
  if (/\bmcp\b/.test(blob)) found.add("mcp");
  if (/\bapi\b/.test(blob) || /\bapis\b/.test(blob)) found.add("api");
  if (/\bcli\b/.test(blob) || blob.includes("command line")) found.add("cli");
  if (blob.includes("self-host") || blob.includes("self host") || blob.includes("on-prem")) {
    found.add("self-hosted");
  }
  if (listing.socials?.github) found.add("self-hosted");
  return [...found];
}
