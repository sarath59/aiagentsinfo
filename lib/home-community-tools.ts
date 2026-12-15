import type { DirectoryListing } from "@/lib/directory";

const HERO_COUNT = 10;
const SECTION_COUNT = 6;

/** UTC ISO week id, e.g. 2026-W50 — stable seed for the weekly logo rotation. */
export function isoWeekId(date = new Date()) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

function hashSeed(value: string) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number) {
  let t = seed;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle<T>(items: T[], seed: string) {
  const out = [...items];
  const rand = mulberry32(hashSeed(seed));
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Approved community listings that already have a logo URL (required for the home strip). */
export function communityListingsWithLogos(listings: DirectoryListing[]) {
  return listings
    .filter((listing) => listing.communitySubmitted === true && Boolean(listing.logo?.trim()))
    .sort((a, b) => a.slug.localeCompare(b.slug));
}

/**
 * Weekly-rotating community tools with logos for the homepage.
 * Same week → same set; flips automatically when the ISO week changes (after revalidate).
 */
export function weeklyCommunityLogoTools(
  listings: DirectoryListing[],
  count = HERO_COUNT,
  date = new Date(),
) {
  const pool = communityListingsWithLogos(listings);
  if (!pool.length) return [];
  const week = isoWeekId(date);
  return seededShuffle(pool, `home-logos:${week}`).slice(0, Math.min(count, pool.length));
}

export const HOME_HERO_LOGO_COUNT = HERO_COUNT;
export const HOME_SECTION_LOGO_COUNT = SECTION_COUNT;
