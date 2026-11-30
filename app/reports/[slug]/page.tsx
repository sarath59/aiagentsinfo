import { notFound } from "next/navigation";
import { StoredPostView } from "@/components/StoredPostView";
import { fileBasedContentExists } from "@/lib/file-based-content";
import {
  getPublishedPostSafe,
  listPublishedPostsSafe,
  storedPostMetadata,
} from "@/lib/stored-post-page";

export const dynamicParams = true;

export async function generateStaticParams() {
  const stored = await listPublishedPostsSafe("report");
  return stored.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (await fileBasedContentExists("report", slug)) return {};
  const stored = await getPublishedPostSafe("report", slug);
  if (!stored) return {};
  return storedPostMetadata(stored);
}

export default async function StoredReportPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  // Dedicated app/reports/<slug>/page.tsx routes take precedence at the filesystem
  // level; this guard keeps a stray DB row from rendering if that ever changes.
  if (await fileBasedContentExists("report", slug)) notFound();
  const stored = await getPublishedPostSafe("report", slug);
  if (!stored) notFound();
  return <StoredPostView post={stored} />;
}
