/** Paid listing funnel events. Keep names stable; PostHog insights are built on them. */
export const PAID_LISTING_EVENTS = {
  ctaClicked: "paid_listing_cta_clicked",
  emailClicked: "paid_listing_email_clicked",
  formStarted: "paid_listing_form_started",
  checkoutSubmitted: "paid_listing_checkout_submitted",
  leadSaved: "paid_listing_lead_saved",
  leadFailed: "paid_listing_lead_failed",
} as const;

/** Spread onto a link or button so the global click listener captures it. */
export function phClick(event: string, placement: string) {
  return { "data-ph-event": event, "data-ph-placement": placement };
}
