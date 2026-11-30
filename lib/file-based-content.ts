/**
 * Detects slugs that already belong to file- or code-backed pages so the
 * publish API can return 409 instead of shadowing them with a database row.
 *
 * Report slugs are hardcoded: Vercel does not ship `app/reports/*` folders for
 * a runtime readdir on the publish route.
 */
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

const DEDICATED_REPORT_SLUGS = new Set([
  "agent-harness-benchmark-november-2026",
  "ai-agent-framework-github-stats-november-2026",
  "ai-agent-frameworks-next-6-months",
  "ai-agent-vendor-robots-txt-november-2026",
  "ai-agents-in-2027",
  "ai-agents-in-production-2026",
  "ai-agents-next-12-months",
  "ai-agents-next-6-months",
  "ai-answer-crawlers-november-2026",
  "ai-coding-agents-next-30-days",
  "ai-coding-agents-next-6-months",
  "ai-shopping-agents-next-30-days",
  "ai-shopping-agents-next-6-months",
  "browser-and-computer-use-agents-next-6-months",
  "enterprise-agent-platforms-next-6-months",
  "googleagent-gemini-4-hydrogen-fetches-november-2026",
  "mcp-next-6-months",
  "voice-agents-next-6-months",
  "web-search-tools-for-ai-agents-november-2026",
]);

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
    case "report":
      return DEDICATED_REPORT_SLUGS.has(slug);
    case "compare":
      // File-based /compare pages do not exist yet; /directory/compare is a different route.
      return false;
  }
}
