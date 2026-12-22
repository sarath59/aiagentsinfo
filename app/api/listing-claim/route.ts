import { NextResponse } from "next/server";
import { getDirectoryListing } from "@/lib/directory";
import { listingChecklist, listingUpdateMailto, parseChecklistNeeds } from "@/lib/listing-checklist";

export const runtime = "nodejs";

const SLUG_PATTERN = /^[a-z0-9-]{1,120}$/;

export async function GET(request: Request) {
  const url = new URL(request.url);
  const slug = url.searchParams.get("slug")?.trim() ?? "";
  if (!SLUG_PATTERN.test(slug)) return notFound();
  const listing = await getDirectoryListing(slug);
  if (!listing) return notFound();
  const needs = parseChecklistNeeds(url.searchParams.get("need") ?? undefined);
  return NextResponse.json(
    {
      name: listing.name,
      slug: listing.slug,
      mailto: listingUpdateMailto(listing, needs),
      needsCount: needs.length,
      checklist: listingChecklist(listing),
    },
    { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } },
  );
}

function notFound() {
  return NextResponse.json(
    { ok: false },
    { status: 404, headers: { "Cache-Control": "public, s-maxage=3600" } },
  );
}
