import { Suspense } from "react";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { DataSourceLine } from "@/components/DataSourceLine";
import { CompanyLogo } from "@/components/CompanyLogo";
import { ContentDeskNav } from "@/components/ContentDeskNav";
import { PageHeader } from "@/components/PageHeader";
import { ResearchHub, ResearchHubView, type ResearchHubCard } from "@/components/ResearchHub";
import { getResearchDocs, researchTopics, researchTypeTitle, researchTypes } from "@/lib/research";
import { defaultMetadata } from "@/lib/seo";
import { listIndexableStoredPosts, storedPostCardProps } from "@/lib/stored-post-page";

export const revalidate = 3600;

export function generateMetadata() {
  return defaultMetadata(
    "Papers with their own pages",
    "Paper breakdowns, original reports, and benchmark notes. Every entry is its own citable page.",
    "/research",
    { canonicalPath: "/research" },
  );
}

export default async function ResearchIndexPage() {
  const [docs, stored] = await Promise.all([getResearchDocs(), listIndexableStoredPosts("research")]);
  const fileSlugs = new Set(docs.map((doc) => doc.slug));
  const storedCards = stored
    .filter((post) => !fileSlugs.has(post.slug))
    .map((post) => storedPostCardProps(post));
  const updated = [
    ...docs.map((doc) => doc.updated ?? doc.date),
    ...stored.map((post) => post.updatedAt),
  ]
    .sort()
    .at(-1);
  const hubDocs: ResearchHubCard[] = docs.map((doc) => ({
    href: `/research/${doc.slug}`,
    kicker: researchTypeTitle(doc.type),
    title: doc.title,
    description: doc.description,
    date: doc.date,
    readingMinutes: doc.readingMinutes,
    topics: doc.topics,
    type: doc.type,
  }));
  const hubProps = {
    docs: hubDocs,
    stored: storedCards,
    types: researchTypes.map(({ slug, title }) => ({ slug, title })),
    topics: researchTopics(docs),
    emptyBody: (
      <>
        Paper pages will appear when there is a real{" "}
        <span className="inline-flex items-center gap-1 align-middle">
          <CompanyLogo name="arXiv" src="/logos/arxiv.png" size={16} />
          arXiv
        </span>{" "}
        or DOI link and the authors are correct.
      </>
    ),
  };

  return (
    <>
      <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Research", path: "/research" }]} />
      <PageHeader
        kicker="Research desk"
        title="Papers with their own pages"
        summary="A note appears here when the paper, the link, and the authors check out. Citations are not invented."
      />
      <div className="mx-auto max-w-6xl px-4 pb-20">
        <ContentDeskNav current="/research" />
        <Suspense fallback={<ResearchHubView {...hubProps} params={null} />}>
          <ResearchHub {...hubProps} />
        </Suspense>
        {updated ? <DataSourceLine title="Research" updated={updated} path="/research" showCite /> : null}
      </div>
    </>
  );
}
