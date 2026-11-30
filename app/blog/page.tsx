import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ContentCard } from "@/components/ContentCard";
import { ContentDeskNav } from "@/components/ContentDeskNav";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { Pagination } from "@/components/Pagination";
import { blogCategories, categoryTitle, getBlogPosts } from "@/lib/blog";
import { defaultMetadata } from "@/lib/seo";
import { listIndexableStoredPosts, storedPostCardProps } from "@/lib/stored-post-page";
import { normalizeQuery, paginate } from "@/lib/utils";

const PER_PAGE = 6;

type HubPost = {
  slug: string;
  href: string;
  kicker: string;
  title: string;
  description: string;
  date: string;
  readingMinutes: number;
  category?: string;
};

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; page?: string }>;
}) {
  const params = await searchParams;
  const category = normalizeQuery(params.category);
  const page = Number(normalizeQuery(params.page) || "1");
  const variant = Boolean(category) || page > 1;
  return defaultMetadata(
    "Writing from the desk",
    "News, explainers, and guides about AI agents, written in plain English for adults.",
    "/blog",
    { index: !variant, canonicalPath: "/blog" },
  );
}

export default async function BlogIndexPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; page?: string }>;
}) {
  const params = await searchParams;
  const category = normalizeQuery(params.category);
  const page = Number(normalizeQuery(params.page) || "1");
  const [posts, stored] = await Promise.all([getBlogPosts(), listIndexableStoredPosts("blog")]);
  const fileSlugs = new Set(posts.map((post) => post.slug));
  const hubPosts: HubPost[] = [
    ...posts.map((post) => ({
      slug: post.slug,
      href: `/blog/${post.slug}`,
      kicker: categoryTitle(post.category),
      title: post.title,
      description: post.description,
      date: post.date,
      readingMinutes: post.readingMinutes,
      category: post.category,
    })),
    ...stored
      .filter((post) => !fileSlugs.has(post.slug))
      .map((post) => {
        const card = storedPostCardProps(post);
        return {
          slug: post.slug,
          href: card.href,
          kicker: card.kicker,
          title: card.title,
          description: card.description,
          date: card.date,
          readingMinutes: card.readingMinutes,
        };
      }),
  ].sort((a, b) => b.date.localeCompare(a.date));

  const filtered = category ? hubPosts.filter((post) => post.category === category) : hubPosts;
  const result = paginate(filtered, page, PER_PAGE);
  const hrefFor = (next: number) => {
    const query = new URLSearchParams();
    if (category) query.set("category", category);
    if (next > 1) query.set("page", String(next));
    const qs = query.toString();
    return qs ? `/blog?${qs}` : "/blog";
  };

  return (
    <>
      <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Blog", path: "/blog" }]} />
      <PageHeader
        kicker="Blog"
        title="Writing from the desk"
        summary="Explainers, news, and guides about AI agents. A post appears here when it is ready to publish."
      />
      <div className="mx-auto max-w-6xl px-4 pb-20">
        <ContentDeskNav current="/blog" />
        {hubPosts.length ? (
          <div className="flex flex-wrap gap-2">
            <Link href="/blog" className={`chip ${!category ? "chip-active" : ""}`}>
              All
            </Link>
            {blogCategories.map((item) => (
              <Link
                key={item.slug}
                href={`/blog?category=${item.slug}`}
                className={`chip ${category === item.slug ? "chip-active" : ""}`}
              >
                {item.title}
              </Link>
            ))}
          </div>
        ) : null}
        <div className="content-grid mt-8">
          {hubPosts.length === 0 ? (
            <EmptyState
              title="First articles publishing soon"
              body="Explainers, news, and guides will appear here as they are published."
            />
          ) : result.items.length ? (
            result.items.map((post) => (
              <ContentCard
                key={post.slug}
                href={post.href}
                kicker={post.kicker}
                title={post.title}
                description={post.description}
                date={post.date}
                readingMinutes={post.readingMinutes}
              />
            ))
          ) : (
            <EmptyState
              title="No posts in this category yet"
              body="Try another category. Nothing is filled in to make the grid look busy."
              href="/blog"
              cta="All posts"
            />
          )}
        </div>
        <Pagination page={result.page} totalPages={result.totalPages} hrefFor={hrefFor} />
      </div>
    </>
  );
}
