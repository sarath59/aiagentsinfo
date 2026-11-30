/**
 * Server-only. Editorial posts in Supabase `posts`.
 * Uses the same REST + secret-key pattern as submission-store.ts.
 * Never import this from a Client Component or expose SUPABASE_SECRET_KEY to the browser.
 */
import { revalidateTag, unstable_cache } from "next/cache";
import { redactSupabase, supabaseConfig, supabaseHeaders } from "@/lib/supabase";

const TABLE = "posts";

export const STORED_POSTS_TAG = "stored-posts";

export function storedPostTag(type: PostType, slug: string) {
  return `stored-post:${type}:${slug}`;
}

export const STORED_POSTS_REVALIDATE_SECONDS = 3600;

export const POST_TYPES = ["report", "research", "best", "compare", "glossary", "blog"] as const;
export type PostType = (typeof POST_TYPES)[number];

export type PostStatus = "draft" | "published";

export type PostFaq = { question: string; answer: string };

export type PostRecord = {
  id: number;
  type: PostType;
  slug: string;
  title: string;
  h1: string;
  metaDescription: string;
  excerpt: string;
  contentMarkdown: string;
  faq: PostFaq[];
  tags: string[];
  heroImageUrl: string;
  author: string;
  status: PostStatus;
  noindex: boolean;
  publishedAt: string | null;
  updatedAt: string;
};

/** Fields accepted on upsert (publish / update). */
export type PostUpsertInput = {
  type: PostType;
  slug: string;
  title: string;
  h1: string;
  metaDescription: string;
  excerpt: string;
  contentMarkdown: string;
  faq?: PostFaq[];
  tags?: string[];
  heroImageUrl?: string;
  author?: string;
  noindex?: boolean;
  status?: PostStatus;
};

export type PostWriteResult =
  | { ok: true; post: PostRecord }
  | { ok: false; reason: "store" | "not_found" | "invalid"; status: number; message?: string };

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const PUBLIC_COLUMNS = [
  "id",
  "type",
  "slug",
  "title",
  "h1",
  "meta_description",
  "excerpt",
  "content_markdown",
  "faq",
  "tags",
  "hero_image_url",
  "author",
  "status",
  "noindex",
  "published_at",
  "updated_at",
].join(",");

type StoredRow = {
  id: number;
  type: string;
  slug: string;
  title: string;
  h1: string;
  meta_description: string;
  excerpt: string;
  content_markdown: string;
  faq: unknown;
  tags: string[] | null;
  hero_image_url: string;
  author: string;
  status: string;
  noindex: boolean;
  published_at: string | null;
  updated_at: string;
};

export function isPostType(value: string): value is PostType {
  return (POST_TYPES as readonly string[]).includes(value);
}

function encodeFilter(value: string) {
  return encodeURIComponent(value);
}

function parseFaq(value: unknown): PostFaq[] {
  if (!Array.isArray(value)) return [];
  const out: PostFaq[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const question = typeof row.question === "string" ? row.question.trim() : "";
    const answer = typeof row.answer === "string" ? row.answer.trim() : "";
    if (!question || !answer) continue;
    out.push({ question, answer });
  }
  return out;
}

function rowToPost(row: StoredRow): PostRecord | null {
  if (!isPostType(row.type)) return null;
  if (row.status !== "draft" && row.status !== "published") return null;
  if (!row.slug || !SLUG_RE.test(row.slug)) return null;
  return {
    id: row.id,
    type: row.type,
    slug: row.slug,
    title: row.title,
    h1: row.h1 || row.title,
    metaDescription: row.meta_description ?? "",
    excerpt: row.excerpt ?? "",
    contentMarkdown: row.content_markdown ?? "",
    faq: parseFaq(row.faq),
    tags: Array.isArray(row.tags) ? row.tags.filter((tag) => typeof tag === "string") : [],
    heroImageUrl: row.hero_image_url ?? "",
    author: row.author ?? "",
    status: row.status,
    noindex: Boolean(row.noindex),
    publishedAt: row.published_at,
    updatedAt: row.updated_at,
  };
}

function postToRow(input: PostUpsertInput, status: PostStatus) {
  return {
    type: input.type,
    slug: input.slug,
    title: input.title,
    h1: input.h1 || input.title,
    meta_description: input.metaDescription,
    excerpt: input.excerpt,
    content_markdown: input.contentMarkdown,
    faq: input.faq ?? [],
    tags: input.tags ?? [],
    hero_image_url: input.heroImageUrl ?? "",
    author: input.author ?? "",
    status,
    noindex: Boolean(input.noindex),
  };
}

async function requestRows(queryWithoutSelect: string): Promise<StoredRow[]> {
  const config = supabaseConfig();
  if (!config) return [];
  const response = await fetch(`${config.restUrl}/${TABLE}?select=${PUBLIC_COLUMNS}&${queryWithoutSelect}`, {
    headers: supabaseHeaders(config),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Supabase posts read failed (HTTP ${response.status}): ${redactSupabase(body, config)}`);
  }
  const rows: unknown = await response.json();
  if (!Array.isArray(rows)) throw new Error("Supabase posts read did not return a list.");
  return rows as StoredRow[];
}

function assertTypeSlug(type: string, slug: string): type is PostType {
  return isPostType(type) && slug.length > 0 && slug.length <= 160 && SLUG_RE.test(slug);
}

/** One published post by type + slug. Null when missing or Supabase is not configured. */
export async function getPublishedPost(type: PostType, slug: string): Promise<PostRecord | null> {
  if (!supabaseConfig() || !assertTypeSlug(type, slug)) return null;
  const row = await unstable_cache(
    async () => {
      const rows = await requestRows(
        `type=eq.${encodeFilter(type)}&slug=eq.${encodeFilter(slug)}&status=eq.published&limit=1`,
      );
      return rows[0] ?? null;
    },
    ["stored-post-v1", type, slug],
    {
      tags: [STORED_POSTS_TAG, storedPostTag(type, slug)],
      revalidate: STORED_POSTS_REVALIDATE_SECONDS,
    },
  )();
  return row ? rowToPost(row) : null;
}

/** Any-status row by type + slug. Uncached; for publish/update checks. */
export async function getStoredPost(type: PostType, slug: string): Promise<PostRecord | null> {
  if (!supabaseConfig() || !assertTypeSlug(type, slug)) return null;
  const rows = await requestRows(
    `type=eq.${encodeFilter(type)}&slug=eq.${encodeFilter(slug)}&limit=1`,
  );
  return rows[0] ? rowToPost(rows[0]) : null;
}

/** Published posts for one type, newest first. Empty when Supabase is not configured. */
export async function listPublishedPosts(type: PostType): Promise<PostRecord[]> {
  if (!supabaseConfig() || !isPostType(type)) return [];
  const rows = await unstable_cache(
    async () =>
      requestRows(
        `type=eq.${encodeFilter(type)}&status=eq.published&order=published_at.desc.nullslast,updated_at.desc&limit=500`,
      ),
    ["stored-posts-list-v1", type],
    { tags: [STORED_POSTS_TAG], revalidate: STORED_POSTS_REVALIDATE_SECONDS },
  )();
  return rows.flatMap((row) => {
    const post = rowToPost(row);
    return post ? [post] : [];
  });
}

/**
 * Insert or update a post (unique on type+slug). Defaults to published.
 * Uses Prefer: resolution=merge-duplicates.
 */
export async function upsertPost(input: PostUpsertInput): Promise<PostWriteResult> {
  const config = supabaseConfig();
  if (!config) return { ok: false, reason: "store", status: 503, message: "Supabase is not configured." };
  if (!assertTypeSlug(input.type, input.slug)) {
    return { ok: false, reason: "invalid", status: 400, message: "Invalid type or slug." };
  }
  if (!input.title?.trim()) {
    return { ok: false, reason: "invalid", status: 400, message: "Title is required." };
  }

  const status: PostStatus = input.status === "draft" ? "draft" : "published";
  const body = postToRow(input, status);

  let response: Response;
  try {
    response = await fetch(`${config.restUrl}/${TABLE}?on_conflict=type,slug`, {
      method: "POST",
      headers: supabaseHeaders(config, {
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=representation",
      }),
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
  } catch (error) {
    console.error("[posts-store] upsert network", error instanceof Error ? error.message : "error");
    return { ok: false, reason: "store", status: 502 };
  }

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    console.error("[posts-store] upsert", response.status, redactSupabase(text, config));
    return { ok: false, reason: "store", status: 502, message: redactSupabase(text, config) };
  }

  const rows: unknown = await response.json();
  const row = Array.isArray(rows) ? (rows[0] as StoredRow | undefined) : undefined;
  const post = row ? rowToPost(row) : null;
  if (!post) return { ok: false, reason: "store", status: 502, message: "Upsert returned no row." };

  refreshPostCache(post.type, post.slug);
  return { ok: true, post };
}

/** Set status to draft. Returns not_found when no matching row. */
export async function unpublishPost(type: PostType, slug: string): Promise<PostWriteResult> {
  const config = supabaseConfig();
  if (!config) return { ok: false, reason: "store", status: 503, message: "Supabase is not configured." };
  if (!assertTypeSlug(type, slug)) {
    return { ok: false, reason: "invalid", status: 400, message: "Invalid type or slug." };
  }

  let response: Response;
  try {
    response = await fetch(
      `${config.restUrl}/${TABLE}?type=eq.${encodeFilter(type)}&slug=eq.${encodeFilter(slug)}`,
      {
        method: "PATCH",
        headers: supabaseHeaders(config, {
          "Content-Type": "application/json",
          Prefer: "return=representation",
        }),
        body: JSON.stringify({ status: "draft" }),
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      },
    );
  } catch (error) {
    console.error("[posts-store] unpublish network", error instanceof Error ? error.message : "error");
    return { ok: false, reason: "store", status: 502 };
  }

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    console.error("[posts-store] unpublish", response.status, redactSupabase(text, config));
    return { ok: false, reason: "store", status: 502, message: redactSupabase(text, config) };
  }

  const rows: unknown = await response.json();
  if (!Array.isArray(rows) || rows.length === 0) {
    return { ok: false, reason: "not_found", status: 404, message: "Post not found." };
  }
  const post = rowToPost(rows[0] as StoredRow);
  if (!post) return { ok: false, reason: "store", status: 502 };

  refreshPostCache(type, slug);
  return { ok: true, post };
}

/** Bust cached published reads after a write. Path revalidation is left to the publish API. */
export function refreshPostCache(type: PostType, slug: string) {
  revalidateTag(STORED_POSTS_TAG, { expire: 0 });
  revalidateTag(storedPostTag(type, slug), { expire: 0 });
}

/** Public path for a post type + slug (used by later publish / sitemap steps). */
export function postPublicPath(type: PostType, slug: string) {
  switch (type) {
    case "blog":
      return `/blog/${slug}`;
    case "research":
      return `/research/${slug}`;
    case "glossary":
      return `/glossary/${slug}`;
    case "best":
      return `/best/${slug}`;
    case "report":
      return `/reports/${slug}`;
    case "compare":
      return `/compare/${slug}`;
  }
}

export function postHubPath(type: PostType) {
  switch (type) {
    case "blog":
      return "/blog";
    case "research":
      return "/research";
    case "glossary":
      return "/glossary";
    case "best":
      return "/best";
    case "report":
      return "/reports";
    case "compare":
      return "/compare";
  }
}
