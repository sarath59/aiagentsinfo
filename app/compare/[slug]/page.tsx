import { notFound } from "next/navigation";
import { StoredPostView } from "@/components/StoredPostView";
import {
  getPublishedPostSafe,
  listPublishedPostsSafe,
  storedPostMetadata,
} from "@/lib/stored-post-page";

export const dynamicParams = true;

export async function generateStaticParams() {
  const stored = await listPublishedPostsSafe("compare");
  return stored.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const stored = await getPublishedPostSafe("compare", slug);
  if (!stored) return {};
  return storedPostMetadata(stored);
}

export default async function StoredComparePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const stored = await getPublishedPostSafe("compare", slug);
  if (!stored) notFound();
  return <StoredPostView post={stored} />;
}
