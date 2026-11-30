import { timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { fileBasedContentExists } from "@/lib/file-based-content";
import {
  getStoredPost,
  POST_TYPES,
  postHubPath,
  postPublicPath,
  type PostStatus,
  type PostType,
  unpublishPost,
  upsertPost,
} from "@/lib/posts-store";
import { absoluteUrl } from "@/lib/site";

export const runtime = "nodejs";

const MAX_BODY = 500_000;

const slugSchema = z
  .string()
  .min(1)
  .max(160)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase kebab-case");

const faqSchema = z.strictObject({
  question: z.string().trim().min(1).max(300),
  answer: z.string().trim().min(1).max(4000),
});

const typeSchema = z.enum(POST_TYPES);

const publishOrUpdateSchema = z.strictObject({
  action: z.enum(["publish", "update"]),
  type: typeSchema,
  slug: slugSchema,
  title: z.string().trim().min(1).max(200),
  h1: z.string().trim().max(200).optional(),
  metaDescription: z.string().trim().min(1).max(320),
  excerpt: z.string().trim().max(800).optional(),
  contentMarkdown: z.string().min(1).max(400_000),
  faq: z.array(faqSchema).max(40).optional(),
  tags: z.array(z.string().trim().min(1).max(64)).max(40).optional(),
  heroImageUrl: z.string().trim().max(500).optional(),
  author: z.string().trim().max(120).optional(),
  noindex: z.boolean().optional(),
  /** Omit or `published` to go live; `draft` saves without indexing or public render. */
  status: z.enum(["draft", "published"]).optional(),
});

const unpublishSchema = z.strictObject({
  action: z.literal("unpublish"),
  type: typeSchema,
  slug: slugSchema,
});

const bodySchema = z.discriminatedUnion("action", [publishOrUpdateSchema, unpublishSchema]);

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status });
}

function authorize(request: Request) {
  const expected = process.env.PUBLISH_TOKEN?.trim() ?? "";
  if (!expected) return false;
  const header = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(\S+)\s*$/i.exec(header);
  if (!match) return false;
  const a = Buffer.from(match[1]);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function revalidatePostPaths(type: PostType, slug: string) {
  revalidatePath(postPublicPath(type, slug));
  revalidatePath(postHubPath(type));
  revalidatePath("/sitemap.xml");
}

export async function POST(request: Request) {
  if (!authorize(request)) {
    return json({ ok: false, message: "Unauthorized." }, 401);
  }

  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY) {
    return json({ ok: false, message: "Body too large." }, 413);
  }

  const contentType = request.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    return json({ ok: false, message: "Send JSON." }, 415);
  }

  const text = await request.text();
  if (text.length > MAX_BODY) {
    return json({ ok: false, message: "Body too large." }, 413);
  }

  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return json({ ok: false, message: "Invalid JSON." }, 400);
  }

  const parsed = bodySchema.safeParse(raw);
  if (!parsed.success) {
    return json(
      {
        ok: false,
        message: "Validation failed.",
        errors: parsed.error.flatten(),
      },
      400,
    );
  }

  const body = parsed.data;

  if (await fileBasedContentExists(body.type, body.slug)) {
    return json(
      {
        ok: false,
        message: "That slug already belongs to a file-based page.",
        code: "file_conflict",
        path: postPublicPath(body.type, body.slug),
      },
      409,
    );
  }

  if (body.action === "unpublish") {
    const result = await unpublishPost(body.type, body.slug);
    if (!result.ok) {
      const status = result.reason === "not_found" ? 404 : result.status;
      return json(
        { ok: false, message: result.message ?? "Unpublish failed.", reason: result.reason },
        status,
      );
    }
    revalidatePostPaths(body.type, body.slug);
    return json({
      ok: true,
      action: "unpublish",
      type: body.type,
      slug: body.slug,
      status: result.post.status,
      url: absoluteUrl(postPublicPath(body.type, body.slug)),
    });
  }

  if (body.action === "update") {
    let existing: Awaited<ReturnType<typeof getStoredPost>>;
    try {
      existing = await getStoredPost(body.type, body.slug);
    } catch (error) {
      console.error("[publish] getStoredPost", error instanceof Error ? error.message : "error");
      return json({ ok: false, message: "Could not read existing post." }, 502);
    }
    if (!existing) {
      return json({ ok: false, message: "Post not found.", reason: "not_found" }, 404);
    }
  }

  const status: PostStatus = body.status === "draft" ? "draft" : "published";

  const result = await upsertPost({
    type: body.type,
    slug: body.slug,
    title: body.title,
    h1: body.h1 || body.title,
    metaDescription: body.metaDescription,
    excerpt: body.excerpt || body.metaDescription,
    contentMarkdown: body.contentMarkdown,
    faq: body.faq,
    tags: body.tags,
    heroImageUrl: body.heroImageUrl,
    author: body.author,
    noindex: body.noindex,
    status,
  });

  if (!result.ok) {
    return json(
      { ok: false, message: result.message ?? "Store write failed.", reason: result.reason },
      result.status,
    );
  }

  revalidatePostPaths(body.type, body.slug);
  return json({
    ok: true,
    action: body.action,
    type: result.post.type,
    slug: result.post.slug,
    status: result.post.status,
    url: absoluteUrl(postPublicPath(body.type, body.slug)),
    noindex: result.post.noindex,
  });
}
