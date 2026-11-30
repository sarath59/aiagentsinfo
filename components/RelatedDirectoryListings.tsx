import Link from "next/link";
import type { RelatedListingLink } from "@/lib/related-listings";

export function RelatedDirectoryListings({
  items,
  hubs = [],
  heading = "Related tools in the directory",
  intro = "Substantial listings that match this topic. Linked so crawlers and readers can reach product pages from indexed articles.",
}: {
  items: RelatedListingLink[];
  hubs?: { href: string; title: string }[];
  heading?: string;
  intro?: string;
}) {
  if (!items.length && !hubs.length) return null;

  return (
    <section className="mt-12" aria-labelledby="related-directory-heading">
      <h2 id="related-directory-heading" className="font-semibold tracking-tight text-2xl">
        {heading}
      </h2>
      <p className="mt-2 text-sm text-[var(--muted)]">{intro}</p>
      {hubs.length ? (
        <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm">
          {hubs.map((hub) => (
            <li key={hub.href}>
              <Link className="text-[var(--link)] underline" href={hub.href}>
                {hub.title}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      {items.length ? (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {items.map((item) => (
            <li key={item.href} className="rounded-2xl border border-[var(--stroke)] bg-white px-4 py-3">
              <p className="text-xs uppercase tracking-wide text-[var(--muted)]">{item.kicker}</p>
              <Link className="mt-1 block font-semibold text-[var(--link)] underline" href={item.href}>
                {item.title}
              </Link>
              <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">{item.summary}</p>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
