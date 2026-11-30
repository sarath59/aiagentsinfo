import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ComparisonGuide } from "@/components/ComparisonGuide";
import { LinkedText } from "@/components/LinkedText";
import { StoredPostView } from "@/components/StoredPostView";
import { COMPARISON_HUB, comparisonBySlug, type ComparisonPage } from "@/lib/comparisons";
import { consumerComparisons } from "@/lib/consumer-comparisons";
import { getDirectoryListings } from "@/lib/directory";
import {
  buildDirectoryBestPage,
  DIRECTORY_BEST_SPECS,
  directoryBestSpec,
} from "@/lib/directory-best";
import { defaultMetadata } from "@/lib/seo";
import {
  getPublishedPostSafe,
  listPublishedPostsSafe,
  storedPostMetadata,
} from "@/lib/stored-post-page";

// Allow DB-published /best pages after revalidatePath without a full rebuild.
export const dynamicParams = true;

export async function generateStaticParams() {
  const listings = await getDirectoryListings();
  const directory = DIRECTORY_BEST_SPECS.filter((spec) => buildDirectoryBestPage(spec, listings)).map(
    (spec) => ({ slug: spec.slug }),
  );
  const consumers = consumerComparisons
    .filter((page) => page.slug !== "ai-agents-for-small-business")
    .map((page) => ({ slug: page.slug }));
  const stored = await listPublishedPostsSafe("best");
  const slugs = new Set([
    ...consumers.map((item) => item.slug),
    ...directory.map((item) => item.slug),
    ...stored.map((post) => post.slug),
  ]);
  return [...slugs].map((slug) => ({ slug }));
}

async function resolvePage(slug: string): Promise<ComparisonPage | null> {
  const existing = comparisonBySlug(slug);
  if (existing && existing.kind === "consumer") return existing;
  const spec = directoryBestSpec(slug);
  if (!spec) return null;
  const listings = await getDirectoryListings();
  return buildDirectoryBestPage(spec, listings);
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await resolvePage(slug);
  if (page && page.kind === "consumer") {
    return defaultMetadata(page.metaTitle, page.metaDescription, page.path, { absoluteTitle: true });
  }
  const stored = await getPublishedPostSafe("best", slug);
  if (!stored) return {};
  return storedPostMetadata(stored);
}

export default async function ConsumerComparisonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await resolvePage(slug);
  if (!page || page.kind !== "consumer") {
    const stored = await getPublishedPostSafe("best", slug);
    if (stored) return <StoredPostView post={stored} />;
    notFound();
  }

  const toc = [
    ...(page.sections ?? []).map((section) => ({ id: section.id, text: section.heading, level: 2 as const })),
    { id: "comparison-table", text: page.tableHeading, level: 2 as const },
    { id: "best-for", text: page.bestForHeading, level: 2 as const },
    { id: "how-this-was-checked", text: page.methodHeading, level: 2 as const },
    { id: "faq", text: page.faqHeading, level: 2 as const },
  ];

  return (
    <>
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: COMPARISON_HUB.title, path: COMPARISON_HUB.href },
          { name: page.title, path: page.path },
        ]}
      />
      <ComparisonGuide page={page} toc={toc}>
        {(page.sections ?? []).map((section) => (
          <section
            key={section.id}
            id={section.id}
            className={section.id === "direct-answer" ? "article-prose" : "mt-12"}
          >
            {section.id === "direct-answer" ? (
              <h2>{section.heading}</h2>
            ) : (
              <h2 className="text-2xl font-semibold tracking-tight">{section.heading}</h2>
            )}
            {section.paragraphs.map((paragraph) => (
              <p
                key={paragraph.slice(0, 48)}
                className={
                  section.id === "direct-answer"
                    ? undefined
                    : "mt-3 max-w-3xl text-sm leading-relaxed text-[var(--muted)]"
                }
              >
                <LinkedText text={paragraph} />
              </p>
            ))}
          </section>
        ))}
      </ComparisonGuide>
    </>
  );
}
