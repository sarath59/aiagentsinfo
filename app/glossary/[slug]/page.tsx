import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { BestOfLinks } from "@/components/BestOfLinks";
import { MarkdownBody } from "@/components/MarkdownBody";
import { StoredPostView } from "@/components/StoredPostView";
import { comparisonsForGlossary, glossaryShowsBestOf } from "@/lib/comparisons";
import { getGlossaryTerm, getGlossaryTerms } from "@/lib/glossary";
import { JsonLd, defaultMetadata, definedTermJsonLd } from "@/lib/seo";
import {
  getPublishedPostSafe,
  listPublishedPostsSafe,
  storedPostMetadata,
} from "@/lib/stored-post-page";

export async function generateStaticParams() {
  const [terms, stored] = await Promise.all([getGlossaryTerms(), listPublishedPostsSafe("glossary")]);
  const slugs = new Set([...terms.map((term) => term.slug), ...stored.map((post) => post.slug)]);
  return [...slugs].map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const term = await getGlossaryTerm(slug);
  if (term) {
    return defaultMetadata(term.term, term.shortDefinition, `/glossary/${term.slug}`);
  }
  const stored = await getPublishedPostSafe("glossary", slug);
  if (!stored) return {};
  return storedPostMetadata(stored);
}

export default async function GlossaryTermPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const fileTerm = await getGlossaryTerm(slug);
  if (!fileTerm) {
    const stored = await getPublishedPostSafe("glossary", slug);
    if (stored) return <StoredPostView post={stored} />;
    notFound();
  }
  const [term, all] = await Promise.all([Promise.resolve(fileTerm), getGlossaryTerms()]);
  const related = all.filter((other) => term.related?.includes(other.slug));

  return (
    <>
      <JsonLd
        data={definedTermJsonLd({
          name: term.term,
          description: term.shortDefinition,
          path: `/glossary/${term.slug}`,
        })}
      />
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Glossary", path: "/glossary" },
          { name: term.term, path: `/glossary/${term.slug}` },
        ]}
      />
      <article className="mx-auto max-w-3xl px-4 pb-20 pt-10">
        <p className="kicker">Glossary</p>
        <h1 className="display mt-3 text-5xl">{term.term}</h1>
        <p className="mt-4 text-xl text-[var(--muted)]">{term.shortDefinition}</p>
        <div className="mt-10">
          <MarkdownBody html={term.html} />
        </div>
        {glossaryShowsBestOf(term.slug) ? (
          <BestOfLinks
            pages={comparisonsForGlossary(term.slug)}
            intro="Sourced comparisons related to this term. Last verified November 2026."
          />
        ) : null}
        {related.length ? (
          <section className="mt-10">
            <h2 className="font-semibold tracking-tight text-2xl">Related terms</h2>
            <ul className="mt-3 grid gap-2">
              {related.map((item) => (
                <li key={item.slug}>
                  <Link href={`/glossary/${item.slug}`}>{item.term}</Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </article>
    </>
  );
}
