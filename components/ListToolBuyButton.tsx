"use client";

import { PAID_LISTING_EVENTS, phClick } from "@/lib/analytics-events";
import { FEATURED_PRICE_LABEL } from "@/lib/paid-listings/offer";

/** Scrolls to the pre-pay form. */
export function ListToolBuyButton({
  className = "btn-primary focus-ring inline-flex px-7 py-3 text-sm",
  label = `Get AI traffic to your tool · ${FEATURED_PRICE_LABEL}`,
  placement = "list_page_hero",
}: {
  className?: string;
  label?: string;
  placement?: string;
}) {
  return (
    <a href="#list-tool-checkout" className={className} {...phClick(PAID_LISTING_EVENTS.ctaClicked, placement)}>
      {label}
    </a>
  );
}
