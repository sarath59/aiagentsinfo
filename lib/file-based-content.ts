/**
 * Detects slugs that already belong to file- or code-backed pages so the
 * publish API can return 409 instead of shadowing them with a database row.
 */
import { readdir } from "node:fs/promises";
import path from "node:path";
import { getBlogPost } from "@/lib/blog";
import { comparisonBySlug } from "@/lib/comparisons";
import { directoryBestSpec } from "@/lib/directory-best";
import { getGlossaryTerm } from "@/lib/glossary";
import { type PostType } from "@/lib/posts-store";
import { getResearchDoc } from "@/lib/research";

const DEDICATED_BEST_SLUGS = new Set([
  "ai-agent-harnesses",
  "ai-agent-frameworks",
  "ai-coding-agents",
  "computer-use-agents",
  "ai-agent-evaluation-tools",
  "ai-agents-for-small-business",
]);

async function dedicatedReportSlugs() {
  const dir = path.join(process.cwd(), "app", "reports");
  const entries = await readdir(dir, { withFileTypes: true });
  return new Set(
    entries
      .filter((entry) => entry.isDirectory() && entry.name !== "[slug]")
      .map((entry) => entry.name),
  );
}

/** True when this type+slug is already owned by a markdown or TSX page. */
export async function fileBasedContentExists(type: PostType, slug: string): Promise<boolean> {
  switch (type) {
    case "blog":
      return Boolean(await getBlogPost(slug));
    case "research":
      return Boolean(await getResearchDoc(slug));
    case "glossary":
      return Boolean(await getGlossaryTerm(slug));
    case "best": {
      if (DEDICATED_BEST_SLUGS.has(slug)) return true;
      if (directoryBestSpec(slug)) return true;
      const comparison = comparisonBySlug(slug);
      return Boolean(comparison?.path?.startsWith("/best/"));
    }
    case "report": {
      const reports = await dedicatedReportSlugs();
      return reports.has(slug);
    }
    case "compare":
      // File-based /compare pages do not exist yet; /directory/compare is a different route.
      return false;
  }
}
