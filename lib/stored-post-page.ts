/**
 * Helpers for rendering Supabase-backed posts beside file-based pages.
 */
import {
  getPublishedPost,
  listPublishedPosts,
  POST_TYPES,
  postHubPath,
  postPublicPath,
  type PostRecord,
  type PostType,
} from "@/lib/posts-store";
import { defaultMetadata } from "@/lib/seo";
import { site } from "@/lib/site";
import { readingTime } from "@/lib/utils";

const TYPE_LABEL: Record<PostType, string> = {
  blog: "Blog",
  research: "Research",
  glossary: "Glossary",
  best: "Best",
  report: "Report",
  compare: "Compare",
};

export function storedPostTypeLabel(type: PostType) {
  return TYPE_LABEL[type];
}

export function storedPostPath(post: PostRecord) {
  return postPublicPath(post.type, post.slug);
}

export function storedPostHubPath(post: PostRecord) {
  return postHubPath(post.type);
}

export function storedPostByline(post: PostRecord) {
  return post.author.trim() || site.bylines.editorial;
}

export function storedPostPublishedAt(post: PostRecord) {
  return post.publishedAt ?? post.updatedAt;
}

export function storedPostMetadata(post: PostRecord) {
  return defaultMetadata(post.title, post.metaDescription, storedPostPath(post), {
    openGraphType: "article",
    index: !post.noindex,
  });
}

/** Published post or null. DB/network errors log and return null so pages stay 404, not 500. */
export async function getPublishedPostSafe(type: PostType, slug: string): Promise<PostRecord | null> {
  try {
    return await getPublishedPost(type, slug);
  } catch (error) {
    console.error(
      "[stored-post] getPublishedPost",
      type,
      slug,
      error instanceof Error ? error.message : "error",
    );
    return null;
  }
}

/** Published posts for static params / hubs. Empty on DB error. */
export async function listPublishedPostsSafe(type: PostType): Promise<PostRecord[]> {
  try {
    return await listPublishedPosts(type);
  } catch (error) {
    console.error(
      "[stored-post] listPublishedPosts",
      type,
      error instanceof Error ? error.message : "error",
    );
    return [];
  }
}

/** Static params for one type, optionally merged with file-based slugs. */
export async function storedPostStaticParams(type: PostType, fileSlugs: string[] = []) {
  const stored = await listPublishedPostsSafe(type);
  const slugs = new Set([...fileSlugs, ...stored.map((post) => post.slug)]);
  return [...slugs].map((slug) => ({ slug }));
}

/** Published and indexable — for sitemap and public hub cards. */
export function indexableStoredPosts(posts: PostRecord[]) {
  return posts.filter((post) => !post.noindex);
}

export async function listIndexableStoredPosts(type: PostType): Promise<PostRecord[]> {
  return indexableStoredPosts(await listPublishedPostsSafe(type));
}

/** All types. Never throws; empty when Supabase is down. */
export async function listAllIndexableStoredPosts(): Promise<PostRecord[]> {
  const batches = await Promise.all(POST_TYPES.map((type) => listIndexableStoredPosts(type)));
  return batches.flat();
}

export function storedPostCardProps(post: PostRecord) {
  return {
    href: storedPostPath(post),
    kicker: storedPostTypeLabel(post.type),
    title: post.title,
    description: post.excerpt || post.metaDescription,
    date: storedPostPublishedAt(post),
    readingMinutes: readingTime(post.contentMarkdown),
  };
}

export function storedPostSitemapPriority(type: PostType) {
  switch (type) {
    case "blog":
    case "research":
      return 0.8;
    case "best":
      return 0.75;
    case "report":
    case "compare":
      return 0.7;
    case "glossary":
      return 0.6;
  }
}
