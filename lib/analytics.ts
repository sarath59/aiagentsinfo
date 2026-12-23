import posthog from "posthog-js";

/** Client-only. Safe to call before PostHog loads or when it is blocked. */
export function track(event: string, properties?: Record<string, unknown>, beacon = false) {
  try {
    if (!posthog.__loaded) return;
    posthog.capture(event, properties, beacon ? { transport: "sendBeacon" } : undefined);
  } catch {
    // Analytics must never break the page.
  }
}

export function identifyLead(email: string, properties: Record<string, unknown>) {
  try {
    if (!posthog.__loaded) return;
    posthog.identify(email.toLowerCase(), { email: email.toLowerCase(), ...properties });
  } catch {
    // Analytics must never break the page.
  }
}
