"use client";

import { useRef, useState, type FormEvent } from "react";
import { identifyLead, track } from "@/lib/analytics";
import { PAID_LISTING_EVENTS, phClick } from "@/lib/analytics-events";
import {
  FEATURED_DAYS,
  FEATURED_PRICE_LABEL,
  LIST_TOOL_STRIPE_URL,
} from "@/lib/paid-listings/offer";
import { operator } from "@/lib/site";

/** Details first → save lead → Stripe. */
export function ListToolCheckoutForm() {
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [message, setMessage] = useState("");
  const started = useRef(false);

  function onFormFocus() {
    if (started.current) return;
    started.current = true;
    track(PAID_LISTING_EVENTS.formStarted);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email") || "").trim();
    const tool_name = String(data.get("tool_name") || "").trim();
    const tool_url = String(data.get("tool_url") || "").trim();
    const tool_notes = String(data.get("tool_notes") || "").trim();

    setStatus("loading");
    setMessage("");
    track(PAID_LISTING_EVENTS.checkoutSubmitted, { has_notes: Boolean(tool_notes) });

    try {
      const response = await fetch("/api/list-your-tool/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ email, tool_name, tool_url, tool_notes }),
      });
      const json = (await response.json().catch(() => ({}))) as {
        message?: string;
        stripe_url?: string;
        lead_token?: string;
      };
      if (!response.ok) {
        track(PAID_LISTING_EVENTS.leadFailed, { status: response.status });
        setStatus("error");
        setMessage(json.message || "Could not save. Try again or email the desk.");
        return;
      }

      identifyLead(email, { tool_name, tool_url });
      track(PAID_LISTING_EVENTS.leadSaved, { tool_name, tool_url }, true);
      window.location.assign(json.stripe_url || LIST_TOOL_STRIPE_URL);
    } catch {
      track(PAID_LISTING_EVENTS.leadFailed, { status: "network" });
      setStatus("error");
      setMessage(`Network error. Email ${operator.email}, then use the Stripe link.`);
    }
  }

  return (
    <form
      id="list-tool-checkout"
      className="list-tool-form grid gap-4"
      onSubmit={onSubmit}
      onFocus={onFormFocus}
    >
      <div className="list-tool-form-price">
        <p className="list-tool-form-price-amount">{FEATURED_PRICE_LABEL}</p>
        <p className="list-tool-form-price-note">
          USD · {FEATURED_DAYS}-day featured listing · one Stripe payment
        </p>
      </div>
      <label className="grid gap-1.5 text-sm">
        <span className="list-tool-form-label">Work email</span>
        <input
          name="email"
          type="email"
          required
          maxLength={200}
          autoComplete="email"
          className="rounded-2xl border border-[var(--stroke)] bg-white px-4 py-3"
          placeholder="you@company.com"
        />
      </label>
      <label className="grid gap-1.5 text-sm">
        <span className="list-tool-form-label">Product name</span>
        <input
          name="tool_name"
          required
          minLength={2}
          maxLength={120}
          className="rounded-2xl border border-[var(--stroke)] bg-white px-4 py-3"
          placeholder="Acme Agent"
        />
      </label>
      <label className="grid gap-1.5 text-sm">
        <span className="list-tool-form-label">Official website</span>
        <input
          name="tool_url"
          type="url"
          required
          maxLength={500}
          className="rounded-2xl border border-[var(--stroke)] bg-white px-4 py-3"
          placeholder="https://example.com"
        />
      </label>
      <label className="grid gap-1.5 text-sm">
        <span className="list-tool-form-label">One-line pitch (optional)</span>
        <textarea
          name="tool_notes"
          rows={3}
          maxLength={2000}
          className="rounded-2xl border border-[var(--stroke)] bg-white px-4 py-3"
          placeholder="What it does, in one sentence a model can quote."
        />
      </label>
      {message ? <p className="list-tool-form-hint text-sm">{message}</p> : null}
      <button
        type="submit"
        className="btn-primary focus-ring inline-flex px-7 py-3 text-sm"
        disabled={status === "loading"}
      >
        {status === "loading" ? "Saving…" : `Save details & pay ${FEATURED_PRICE_LABEL}`}
      </button>
      <p className="list-tool-form-hint text-xs leading-relaxed">
        {FEATURED_PRICE_LABEL} USD charged on Stripe after we save these details. Need help?{" "}
        <a
          className="underline"
          href={`mailto:${operator.email}`}
          {...phClick(PAID_LISTING_EVENTS.emailClicked, "checkout_form")}
        >
          {operator.email}
        </a>
        .
      </p>
    </form>
  );
}
