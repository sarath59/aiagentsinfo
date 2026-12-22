"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import type { DirectoryIndexEntry } from "@/app/api/directory-index/route";
import { CompanyLogo } from "@/components/CompanyLogo";
import { EmptyState } from "@/components/EmptyState";

type Option = { slug: string; title: string };

export type DirectoryFilterOptions = {
  categories: Option[];
  pricing: Option[];
  useCases: string[];
  audiences: Option[];
  tags: string[];
};

const FILTER_KEYS = ["q", "category", "pricing", "useCase", "audience", "tag"] as const;
type FilterKey = (typeof FILTER_KEYS)[number];
type Filters = Record<FilterKey, string>;

/** Must match the id of the first-page grid rendered by app/directory/page.tsx. */
const GRID_ID = "directory-grid";
const RESULTS_STEP = 48;
const select = "focus-ring rounded-full border border-[var(--stroke)] bg-transparent px-3 py-2 text-sm";

let indexRequest: Promise<DirectoryIndexEntry[]> | null = null;

function loadIndex() {
  indexRequest ??= fetch("/api/directory-index")
    .then((response) => {
      if (!response.ok) throw new Error(String(response.status));
      return response.json() as Promise<DirectoryIndexEntry[]>;
    })
    .catch((error) => {
      indexRequest = null;
      throw error;
    });
  return indexRequest;
}

function readFilters(params: URLSearchParams | null): Filters {
  const filters = {} as Filters;
  for (const key of FILTER_KEYS) filters[key] = params?.get(key)?.trim() ?? "";
  return filters;
}

function matches(entry: DirectoryIndexEntry, filters: Filters, q: string) {
  if (filters.category && entry.category !== filters.category) return false;
  if (filters.pricing && !entry.pricing.includes(filters.pricing)) return false;
  if (filters.useCase && !entry.useCases.includes(filters.useCase)) return false;
  if (filters.audience && !entry.audiences.includes(filters.audience)) return false;
  if (filters.tag && !entry.tags.includes(filters.tag)) return false;
  if (q) {
    const haystack = [entry.name, entry.vendor, entry.summary, entry.tags.join(" "), entry.useCases.join(" ")]
      .join(" ")
      .toLowerCase();
    if (!haystack.includes(q)) return false;
  }
  return true;
}

/**
 * The prerendered page holds the first listings. Filters and search load the
 * cached directory index on demand, so the hub HTML stays small.
 */
export function DirectoryFilters(props: { options: DirectoryFilterOptions; total: number }) {
  const params = useSearchParams();
  return <DirectoryFiltersView {...props} params={params} />;
}

export function DirectoryFiltersView({
  options,
  total,
  params,
}: {
  options: DirectoryFilterOptions;
  total: number;
  params: URLSearchParams | null;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const filters = readFilters(params);
  const filterKey = FILTER_KEYS.map((key) => filters[key]).join("\u0000");
  const active = FILTER_KEYS.some((key) => filters[key]);
  const [results, setResults] = useState<DirectoryIndexEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [limit, setLimit] = useState(RESULTS_STEP);

  useEffect(() => {
    if (filters.audience === "kids") {
      const next = new URLSearchParams(params?.toString());
      next.delete("audience");
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
      return;
    }
    const grid = document.getElementById(GRID_ID);
    if (grid) grid.hidden = active;
    setLimit(RESULTS_STEP);
    if (!active) {
      setResults(null);
      return;
    }
    let cancelled = false;
    const q = filters.q.toLowerCase();
    loadIndex()
      .then((entries) => {
        if (cancelled) return;
        setFailed(false);
        setResults(entries.filter((entry) => matches(entry, filters, q)));
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [filterKey]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const next = new URLSearchParams();
    for (const key of FILTER_KEYS) {
      const value = String(data.get(key) ?? "").trim();
      if (value) next.set(key, value);
    }
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  const categoryTitles = new Map(options.categories.map((item) => [item.slug, item.title]));
  const shown = results?.slice(0, limit) ?? [];

  return (
    <>
      <form
        key={filterKey}
        className="glass mt-6 grid gap-3 rounded-3xl p-4 md:grid-cols-5"
        action="/directory"
        method="get"
        onSubmit={onSubmit}
      >
        <input
          name="q"
          defaultValue={filters.q}
          placeholder="Search listings"
          className="focus-ring rounded-full border border-[var(--stroke)] bg-transparent px-4 py-2 md:col-span-2"
        />
        <select name="category" defaultValue={filters.category} className={select}>
          <option value="">All categories</option>
          {options.categories.map((item) => (
            <option key={item.slug} value={item.slug}>
              {item.title}
            </option>
          ))}
        </select>
        <select name="pricing" defaultValue={filters.pricing} className={select}>
          <option value="">Any pricing</option>
          {options.pricing.map((item) => (
            <option key={item.slug} value={item.slug}>
              {item.title}
            </option>
          ))}
        </select>
        <button className="btn-primary px-5 py-2 text-sm" type="submit">
          Filter
        </button>
        <select name="useCase" defaultValue={filters.useCase} className={select}>
          <option value="">Any use case</option>
          {options.useCases.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <select name="audience" defaultValue={filters.audience} className={select}>
          <option value="">Any audience</option>
          {options.audiences.map((item) => (
            <option key={item.slug} value={item.slug}>
              {item.title}
            </option>
          ))}
        </select>
        <select name="tag" defaultValue={filters.tag} className={`${select} md:col-span-2`}>
          <option value="">Any tag</option>
          {options.tags.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </form>

      <p className="mt-6 text-sm text-[var(--muted)]" aria-live="polite">
        {!active
          ? `${total} listing${total === 1 ? "" : "s"}. The first page is below. Search, filter, or open a category to see the rest.`
          : failed
            ? "The filter could not load. Try again, or browse by category."
            : results
              ? `${results.length} listing${results.length === 1 ? "" : "s"} match`
              : "Filtering…"}
        {" · "}
        <Link href="/badge" className="text-[var(--link)] underline">
          Add the badge
        </Link>
      </p>

      {active && results ? (
        results.length ? (
          <>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {shown.map((entry) => (
                <article key={entry.slug} className="glass lift click-card rounded-3xl p-5 sm:p-6">
                  <div className="flex items-start gap-3.5">
                    <CompanyLogo name={entry.name} src={entry.logo} size="md" />
                    <div className="min-w-0 flex-1">
                      <h2 className="font-semibold tracking-tight text-xl">
                        <Link className="card-stretch focus-ring rounded-sm" href={`/directory/${entry.slug}`}>
                          {entry.name}
                        </Link>
                      </h2>
                      {entry.vendor && entry.vendor !== entry.name ? (
                        <p className="mt-1 text-xs text-[var(--muted)]">{entry.vendor}</p>
                      ) : null}
                    </div>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">{entry.summary}</p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    <Link
                      href={`/directory/category/${entry.category}`}
                      className="chip relative z-10 text-[11px] text-[var(--link)]"
                    >
                      {categoryTitles.get(entry.category) ?? entry.category}
                    </Link>
                    {entry.community ? <span className="chip text-[11px]">Community submitted</span> : null}
                  </div>
                </article>
              ))}
            </div>
            {results.length > limit ? (
              <div className="mt-6 flex justify-center">
                <button
                  type="button"
                  className="btn-ghost px-5 py-2 text-sm"
                  onClick={() => setLimit((current) => current + RESULTS_STEP)}
                >
                  Show more ({results.length - limit} left)
                </button>
              </div>
            ) : null}
          </>
        ) : (
          <div className="mt-4">
            <EmptyState
              title="No listings match these filters"
              body="Clear the filters or submit a tool. Products are not invented to fill the grid."
              href="/directory"
              cta="Reset directory"
            />
          </div>
        )
      ) : null}
    </>
  );
}
