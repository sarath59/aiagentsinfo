import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ContentCard } from "@/components/ContentCard";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { defaultMetadata } from "@/lib/seo";
import { listIndexableStoredPosts, storedPostCardProps } from "@/lib/stored-post-page";

export const metadata = defaultMetadata(
  "Compare",
  "Side-by-side comparisons of AI agents and tools, published from the desk.",
  "/compare",
);

export default async function CompareHubPage() {
  const posts = await listIndexableStoredPosts("compare");
  const cards = posts.map((post) => storedPostCardProps(post));

  return (
    <>
      <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Compare", path: "/compare" }]} />
      <PageHeader
        kicker="Compare"
        title="Compare AI agents and tools"
        summary="Side-by-side write-ups. A page appears here when it is published from the desk. Pair pages for directory listings live under /directory/compare."
      />
      <div className="mx-auto max-w-6xl px-4 pb-20">
        {cards.length === 0 ? (
          <EmptyState
            title="Comparisons publishing soon"
            body="Desk-written compare pages will show up here as they are published."
          />
        ) : (
          <div className="content-grid">
            {cards.map((card) => (
              <ContentCard
                key={card.href}
                href={card.href}
                kicker={card.kicker}
                title={card.title}
                description={card.description}
                date={card.date}
                readingMinutes={card.readingMinutes}
              />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
