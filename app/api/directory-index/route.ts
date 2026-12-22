import { NextResponse } from "next/server";
import { getDirectoryListings } from "@/lib/directory";

export const revalidate = 3600;

export type DirectoryIndexEntry = {
  slug: string;
  name: string;
  vendor: string;
  summary: string;
  category: string;
  pricing: string[];
  useCases: string[];
  audiences: string[];
  tags: string[];
  logo?: string;
  community?: true;
};

export async function GET() {
  const listings = await getDirectoryListings();
  const entries: DirectoryIndexEntry[] = listings.map((listing) => ({
    slug: listing.slug,
    name: listing.name,
    vendor: listing.vendor,
    summary: listing.summary,
    category: listing.category,
    pricing: listing.pricing,
    useCases: listing.useCases,
    audiences: listing.audiences,
    tags: listing.tags,
    ...(listing.logo ? { logo: listing.logo } : {}),
    ...(listing.communitySubmitted ? { community: true as const } : {}),
  }));
  return NextResponse.json(entries, {
    headers: { "Cache-Control": "public, max-age=600, s-maxage=3600, stale-while-revalidate=86400" },
  });
}
