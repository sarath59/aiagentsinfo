import Link from "next/link";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { PageHeader } from "@/components/PageHeader";
import { SubmitClaimPanel } from "@/components/SubmitClaimPanel";
import { SubmitToolForm } from "@/components/SubmitToolForm";
import { getBlogPosts } from "@/lib/blog";
import { getDirectoryListings } from "@/lib/directory";
import { FOUNDER_TOOLS, founderReadingCards } from "@/lib/founder-followup";
import { rankByCategory } from "@/lib/listing-rank";
import { defaultMetadata } from "@/lib/seo";
import { site } from "@/lib/site";

const SUBMIT_TITLE = "Submit your AI tool free — no account, live right away";
const SUBMIT_DESCRIPTION =
  "Submit an AI tool, SaaS product, app, or agent to the directory. No login and no fee. A valid submission goes live as soon as it is saved.";

export const revalidate = 3600;

export function generateMetadata() {
  return defaultMetadata(SUBMIT_TITLE, SUBMIT_DESCRIPTION, "/submit", { canonicalPath: "/submit" });
}

export default async function SubmitPage() {
  const [listings, posts] = await Promise.all([getDirectoryListings(), getBlogPosts()]);
  const followup = {
    rankByCategory: rankByCategory(listings),
    reading: founderReadingCards(posts),
    tools: [...FOUNDER_TOOLS],
  };

  return (
    <>
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: "Submit your tool", path: "/submit" },
        ]}
      />
      <PageHeader
        kicker="Directory"
        title="Submit your tool"
        summary="Free submission to the AI Agents Info directory. No account needed. A valid listing goes live as soon as it is saved."
      />
      <div className="mx-auto grid max-w-2xl gap-12 px-4 pb-20">
        <Suspense fallback={null}>
          <SubmitClaimPanel />
        </Suspense>
        <SubmitToolForm followup={followup} />
        <section className="text-sm leading-relaxed text-[var(--muted)]">
          <h2 className="font-semibold tracking-tight text-2xl text-[var(--fg)]">What happens next</h2>
          <ol className="mt-4 list-decimal space-y-2 pl-5">
            <li>We check that the site responds, the domain is new, and the text can be published. Keyboard-mash is rejected. A one-line slogan can go live for visitors and stay out of search. Read the <Link href="/editorial-policy">editorial policy</Link>.</li>
            <li>We save the listing to the directory, with your email so we can contact you. The directory page does not show your email.</li>
            <li>Your tool page is live as soon as the form confirms the submission.</li>
          </ol>
          <p className="mt-4">
            If the form cannot save, it gives you an email draft to {site.email}. Do not send passwords, private metrics, or other secrets.
          </p>
        </section>
      </div>
    </>
  );
}
