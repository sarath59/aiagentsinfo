"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ListingChecklist } from "@/components/ListingChecklist";
import type { ChecklistItem } from "@/lib/listing-checklist";
import { absoluteUrl } from "@/lib/site";

type ClaimListing = {
  name: string;
  slug: string;
  mailto: string;
  needsCount: number;
  checklist: ChecklistItem[];
};

/** Shown on /submit?claim=slug when the product is already listed. */
export function SubmitClaimPanel() {
  const params = useSearchParams();
  const claim = params.get("claim")?.trim() ?? "";
  const need = params.get("need")?.trim() ?? "";
  const [listing, setListing] = useState<ClaimListing | null>(null);

  useEffect(() => {
    if (!claim) {
      setListing(null);
      return;
    }
    const controller = new AbortController();
    const query = new URLSearchParams({ slug: claim });
    if (need) query.set("need", need);
    fetch(`/api/listing-claim?${query}`, { signal: controller.signal })
      .then((response) => (response.ok ? (response.json() as Promise<ClaimListing>) : null))
      .then((data) => setListing(data))
      .catch(() => {});
    return () => controller.abort();
  }, [claim, need]);

  if (!listing) return null;
  const { needsCount } = listing;
  return (
    <div className="grid gap-6">
      <p className="rounded-3xl border border-[var(--stroke)] bg-white p-5 text-sm leading-relaxed">
        {listing.name} is already listed at{" "}
        <Link href={`/directory/${listing.slug}`}>{absoluteUrl(`/directory/${listing.slug}`)}</Link>. To claim or update
        that page, email the desk. The form below is for a product that is not listed yet. A duplicate domain is not
        published twice.
        {listing.mailto ? (
          <>
            {" "}
            <a className="text-[var(--link)] underline" href={listing.mailto}>
              Email an update for {listing.name}
              {needsCount ? ` (${needsCount} missing field${needsCount === 1 ? "" : "s"})` : ""}
            </a>
            .
          </>
        ) : null}
      </p>
      <ListingChecklist
        items={listing.checklist}
        slug={listing.slug}
        intro="Checked against the live listing. Each missing line opens an email to the desk with that field named. There is no login."
      />
    </div>
  );
}
