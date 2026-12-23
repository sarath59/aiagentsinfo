import posthog from "posthog-js";

// Project tokens (phc_) are public by design; they only allow sending events.
const POSTHOG_TOKEN = process.env.NEXT_PUBLIC_POSTHOG_KEY || "phc_vwuB6GWDPQzcREMkxKrHvUYQM5RWhwzkCCzLwUZzp9Cc";
const POSTHOG_HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com";

if (process.env.NODE_ENV === "production") {
  try {
    posthog.init(POSTHOG_TOKEN, {
      api_host: POSTHOG_HOST,
      defaults: "2026-08-30",
    });

    // Server-rendered links opt in with data-ph-event / data-ph-placement.
    document.addEventListener(
      "click",
      (event) => {
        const target = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-ph-event]") : null;
        if (!target?.dataset.phEvent) return;
        posthog.capture(
          target.dataset.phEvent,
          {
            placement: target.dataset.phPlacement,
            href: target.getAttribute("href") ?? undefined,
            page: window.location.pathname,
          },
          { transport: "sendBeacon" },
        );
      },
      { capture: true },
    );
  } catch {
    // Analytics must never break the page.
  }
}
