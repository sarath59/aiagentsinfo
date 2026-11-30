import Link from "next/link";
import { ArticleTemplate } from "@/components/ArticleTemplate";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { MarkdownBody } from "@/components/MarkdownBody";
import { extractToc, renderMarkdown } from "@/lib/markdown";
import type { PostRecord } from "@/lib/posts-store";
import { JsonLd, articleJsonLd, faqPageJsonLd } from "@/lib/seo";
import {
  storedPostByline,
  storedPostHubPath,
  storedPostPath,
  storedPostPublishedAt,
  storedPostTypeLabel,
} from "@/lib/stored-post-page";
import { readingTime } from "@/lib/utils";

/** Renders a published database post with the shared article chrome. */
export async function StoredPostView({ post }: { post: PostRecord }) {
  const path = storedPostPath(post);
  const hub = storedPostHubPath(post);
  const label = storedPostTypeLabel(post.type);
  const byline = storedPostByline(post);
  const published = storedPostPublishedAt(post);
  const html = await renderMarkdown(post.contentMarkdown);
  const bodyToc = extractToc(html);
  const toc = [
    ...bodyToc,
    ...(post.faq.length ? [{ id: "faq", text: "FAQ", level: 2 as const }] : []),
  ];
  const title = post.h1.trim() || post.title;

  return (
    <>
      <JsonLd
        data={articleJsonLd({
          title: post.title,
          description: post.metaDescription || post.excerpt,
          path,
          date: published,
          updated: post.updatedAt,
          byline,
        })}
      />
      {post.faq.length ? <JsonLd data={faqPageJsonLd(post.faq)} /> : null}
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: label, path: hub },
          { name: title, path },
        ]}
      />
      <ArticleTemplate
        category={label}
        title={title}
        description={post.excerpt || post.metaDescription}
        published={published}
        updated={post.updatedAt !== published ? post.updatedAt : undefined}
        readingMinutes={readingTime(post.contentMarkdown)}
        byline={byline}
        toc={toc}
        actions={
          <Link className="btn-ghost px-4 py-2 text-sm" href="/editorial-policy">
            Editorial policy
          </Link>
        }
      >
        <MarkdownBody html={html} />
        {post.faq.length ? (
          <section id="faq" className="mt-12">
            <h2>FAQ</h2>
            {post.faq.map((item) => (
              <div key={item.question} className="mt-6">
                <h3>{item.question}</h3>
                <p className="mt-2 whitespace-pre-wrap text-[var(--muted)]">{item.answer}</p>
              </div>
            ))}
          </section>
        ) : null}
      </ArticleTemplate>
    </>
  );
}
