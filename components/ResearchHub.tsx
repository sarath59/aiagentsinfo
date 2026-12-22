"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { ContentCard } from "@/components/ContentCard";
import { EmptyState } from "@/components/EmptyState";

export type ResearchHubCard = {
  href: string;
  kicker: string;
  title: string;
  description: string;
  date: string;
  readingMinutes: number;
  topics?: string[];
  type?: string;
};

type ResearchHubProps = {
  docs: ResearchHubCard[];
  stored: ResearchHubCard[];
  types: { slug: string; title: string }[];
  topics: string[];
  emptyBody: ReactNode;
};

export function ResearchHub(props: ResearchHubProps) {
  const params = useSearchParams();
  return <ResearchHubView {...props} params={params} />;
}

export function ResearchHubView({
  docs,
  stored,
  types,
  topics,
  emptyBody,
  params,
}: ResearchHubProps & { params: URLSearchParams | null }) {
  const topic = params?.get("topic")?.trim() ?? "";
  const type = params?.get("type")?.trim() ?? "";
  const filtered = docs.filter((doc) => {
    if (topic && !doc.topics?.includes(topic)) return false;
    if (type && doc.type !== type) return false;
    return true;
  });
  // Stored research has no file topics/types — show it on the unfiltered hub only.
  const showStored = !topic && !type;
  const hasAny = docs.length > 0 || stored.length > 0;
  const cards = showStored ? [...filtered, ...stored] : filtered;

  const hrefFor = (next: { topic?: string; type?: string }) => {
    const query = new URLSearchParams();
    const nextTopic = next.topic ?? topic;
    const nextType = next.type ?? type;
    if (nextTopic) query.set("topic", nextTopic);
    if (nextType) query.set("type", nextType);
    const qs = query.toString();
    return qs ? `/research?${qs}` : "/research";
  };

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Link href="/research" className="chip">
          Reset
        </Link>
        {types.map((item) => (
          <Link
            key={item.slug}
            href={hrefFor({ type: item.slug, topic: topic || undefined })}
            className={`chip ${type === item.slug ? "chip-active" : ""}`}
          >
            {item.title}
          </Link>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {topics.map((item) => (
          <Link
            key={item}
            href={hrefFor({ topic: item, type: type || undefined })}
            className={`chip ${topic === item ? "chip-active" : ""}`}
          >
            {item}
          </Link>
        ))}
      </div>
      <div className="content-grid mt-8">
        {!hasAny ? (
          <EmptyState title="Research notes publishing soon" body={emptyBody} />
        ) : cards.length ? (
          cards.map((card) => (
            <ContentCard
              key={card.href}
              href={card.href}
              kicker={card.kicker}
              title={card.title}
              description={card.description}
              date={card.date}
              readingMinutes={card.readingMinutes}
            />
          ))
        ) : (
          <EmptyState
            title="No research matches these filters"
            body="Reset the filters. Papers are not added to fill an empty grid."
            href="/research"
            cta="All research"
          />
        )}
      </div>
    </>
  );
}
