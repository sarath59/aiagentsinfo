"use client";

import Link from "next/link";
import { PAID_LISTING_EVENTS, phClick } from "@/lib/analytics-events";
import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";
import { CompanyLogo } from "@/components/CompanyLogo";
import type { LogoTile } from "@/lib/companies";
import { LIST_TOOL_PATH } from "@/lib/paid-listings/offer";

export type HomeHeroTool = {
  slug: string;
  name: string;
  logo?: string;
  tile?: LogoTile;
};

/** First viewport: community logo wall + paid traffic CTA. */
export function HomeToolsHero({ tools, toolCount }: { tools: HomeHeroTool[]; toolCount: string }) {
  const router = useRouter();

  function onWallClick(event: MouseEvent<HTMLElement>) {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.closest("a, button, [data-hero-stop]")) return;
    router.push("/directory");
  }

  return (
    <section
      className="home-tools-hero"
      aria-label="Community tools in the directory"
      onClick={onWallClick}
    >
      <div className="home-tools-hero-fx" aria-hidden="true" />
      <h1 id="home-heading" className="sr-only">
        AI Agents Info directory
      </h1>

      <div className="home-tools-hero-cta-wrap" data-hero-stop>
        <Link
          href={LIST_TOOL_PATH}
          className="btn-primary focus-ring home-tools-hero-big-cta"
          {...phClick(PAID_LISTING_EVENTS.ctaClicked, "home_hero")}
        >
          Get AI traffic to your tool
        </Link>
        <p className="home-tools-hero-count">
          <Link href="/directory" className="focus-ring">
            {toolCount} tools live
          </Link>
        </p>
        <p className="home-tools-hero-sub">
          Logos rotate weekly from maker submissions
        </p>
      </div>

      {tools.length ? (
        <ul className="home-tools-logo-wall" aria-label="This week’s community tools">
          {tools.map((tool) => (
            <li key={tool.slug}>
              <Link
                href={`/directory/${tool.slug}`}
                className="home-tools-logo-tile focus-ring"
                title={tool.name}
                aria-label={tool.name}
              >
                <CompanyLogo name={tool.name} src={tool.logo || undefined} tile={tool.tile} size="lg" />
              </Link>
            </li>
          ))}
        </ul>
      ) : null}

      <p className="home-tools-hero-hint" data-hero-stop>
        <Link href="/directory" className="focus-ring">
          Open the full directory
        </Link>
        {" · "}
        <Link href="/submit" className="focus-ring">
          Submit free
        </Link>
      </p>
    </section>
  );
}
