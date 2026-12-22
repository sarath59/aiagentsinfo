import type { Metadata } from "next";
import { absoluteUrl, site } from "@/lib/site";
import { assertStructuredData, defaultSocialImage } from "@/lib/structured-data";

export {
  articleJsonLd,
  authorNode,
  breadcrumbJsonLd,
  datasetJsonLd,
  datasetLicenseUrl,
  defaultSocialImage,
  definedTermJsonLd,
  faqPageJsonLd,
  itemListJsonLd,
  organizationJsonLd,
  softwareApplicationJsonLd,
  profilePageJsonLd,
  researchArticleJsonLd,
  webPageJsonLd,
  websiteJsonLd,
} from "@/lib/structured-data";

export const indexRobots: Metadata["robots"] = {
  index: true,
  follow: true,
  googleBot: {
    index: true,
    follow: true,
    "max-image-preview": "large",
    "max-snippet": -1,
    "max-video-preview": -1,
  },
};

export const noindexRobots: Metadata["robots"] = {
  index: false,
  follow: true,
};

export function JsonLd({ data }: { data: Record<string, unknown> | unknown[] }) {
  assertStructuredData(data);
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

type MetaOptions = {
  index?: boolean;
  /** Clean URL when this response is a filtered or paginated variant. */
  canonicalPath?: string;
  /**
   * Open Graph object type. `article` is only for pages that already emit Article JSON-LD.
   * Reports stay `website`; their structured data is Dataset, not Article.
   */
  openGraphType?: "website" | "article";
  /** Skip the "%s · AI Agents Info" template so the title tag can stay under 60 characters. */
  absoluteTitle?: boolean;
};

export function defaultMetadata(title: string, description: string, path = "/", options: MetaOptions = {}) {
  const index = options.index !== false;
  const canonical = absoluteUrl(options.canonicalPath ?? path);
  const openGraphType = options.openGraphType ?? "website";
  return {
    title: options.absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical },
    openGraph: {
      title: `${title} · ${site.name}`,
      description,
      url: canonical,
      siteName: site.name,
      type: openGraphType,
      locale: site.locale,
      images: [defaultSocialImage()],
    },
    twitter: {
      card: "summary_large_image" as const,
      title: `${title} · ${site.name}`,
      description,
      images: [defaultSocialImage()],
    },
    robots: index ? indexRobots : noindexRobots,
  };
}
