import { Suspense } from "react";
import { BlogHub, BlogHubView, type BlogHubPost } from "@/components/BlogHub";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ContentDeskNav } from "@/components/ContentDeskNav";
import { PageHeader } from "@/components/PageHeader";
import { blogCategories, categoryTitle, getBlogPosts } from "@/lib/blog";
import { defaultMetadata } from "@/lib/seo";
import { listIndexableStoredPosts, storedPostCardProps } from "@/lib/stored-post-page";

const PER_PAGE = 6;

export const revalidate = 3600;

export function generateMetadata() {
  return defaultMetadata(
    "Writing from the desk",
    "News, explainers, and guides about AI agents, written in plain English for adults.",
    "/blog",
    { canonicalPath: "/blog" },
  );
}

export default async function BlogIndexPage() {
  const [posts, stored] = await Promise.all([getBlogPosts(), listIndexableStoredPosts("blog")]);
  const fileSlugs = new Set(posts.map((post) => post.slug));
  const hubPosts: BlogHubPost[] = [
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
  const categories = blogCategories.map(({ slug, title }) => ({ slug, title }));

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
        <Suspense fallback={<BlogHubView posts={hubPosts} categories={categories} perPage={PER_PAGE} params={null} />}>
          <BlogHub posts={hubPosts} categories={categories} perPage={PER_PAGE} />
        </Suspense>
      </div>
    </>
  );
}
