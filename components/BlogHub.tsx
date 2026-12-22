"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ContentCard } from "@/components/ContentCard";
import { EmptyState } from "@/components/EmptyState";
import { Pagination } from "@/components/Pagination";
import { paginate } from "@/lib/utils";

export type BlogHubPost = {
  slug: string;
  href: string;
  kicker: string;
  title: string;
  description: string;
  date: string;
  readingMinutes: number;
  category?: string;
};

type BlogHubProps = {
  posts: BlogHubPost[];
  categories: { slug: string; title: string }[];
  perPage: number;
};

export function BlogHub(props: BlogHubProps) {
  const params = useSearchParams();
  return <BlogHubView {...props} params={params} />;
}

export function BlogHubView({
  posts,
  categories,
  perPage,
  params,
}: BlogHubProps & { params: URLSearchParams | null }) {
  const category = params?.get("category")?.trim() ?? "";
  const page = Number(params?.get("page")?.trim() || "1") || 1;
  const filtered = category ? posts.filter((post) => post.category === category) : posts;
  const result = paginate(filtered, page, perPage);
  const hrefFor = (next: number) => {
    const query = new URLSearchParams();
    if (category) query.set("category", category);
    if (next > 1) query.set("page", String(next));
    const qs = query.toString();
    return qs ? `/blog?${qs}` : "/blog";
  };

  return (
    <>
      {posts.length ? (
        <div className="flex flex-wrap gap-2">
          <Link href="/blog" className={`chip ${!category ? "chip-active" : ""}`}>
            All
          </Link>
          {categories.map((item) => (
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
        {posts.length === 0 ? (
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
    </>
  );
}
