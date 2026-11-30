"use client";

import dynamic from "next/dynamic";
import { cloneElement, useCallback, useState, type FormEvent, type ReactElement } from "react";
import { billingPeriods, directoryCategories, pricingModels } from "@/lib/directory-meta";
import { listingPlatforms } from "@/lib/listing-platforms";
import { SubmissionShareKit, type ShareListing } from "@/components/SubmissionShareKit";
import type { FollowupCard } from "@/lib/founder-followup";
import { checklistFromDraft, type ChecklistItem } from "@/lib/listing-checklist";
import type { ListingRankView } from "@/lib/listing-rank";

const HumanCheck = dynamic(() => import("@/components/HumanCheck").then((mod) => mod.HumanCheck), {
  ssr: false,
  loading: () => (
    <div className="grid gap-1.5">
      <p className="text-sm font-medium">Human check</p>
      <p className="text-sm text-[var(--muted)]">Loading human check.</p>
    </div>
  ),
});
import {
  HONEYPOT_FIELD,
  SUBMISSION_SUCCESS_MESSAGE,
  makerTypes,
  submissionMailto,
  summarizeFieldErrors,
  toolTypes,
  validateSubmission,
  type FieldErrors,
  type SubmissionField,
} from "@/lib/submissions";

export type SubmitFollowup = {
  rankByCategory: Record<string, ListingRankView>;
  reading: FollowupCard[];
  tools: FollowupCard[];
};

const inputClass =
  "focus-ring w-full rounded-2xl border border-[var(--stroke)] bg-white px-4 py-3 text-[var(--fg)]";

type ControlProps = {
  id?: string;
  className?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
  "aria-required"?: boolean;
};

const FIELD_IDS: Record<SubmissionField, string> = {
  name: "tool-name",
  website: "tool-website",
  tagline: "tool-tagline",
  description: "tool-description",
  category: "tool-category",
  type: "tool-type",
  pricing: "tool-pricing",
  startingPrice: "tool-starting-price",
  billingPeriod: "tool-billing-period",
  pricingPageUrl: "tool-pricing-url",
  logoUrl: "tool-logo-url",
  makerName: "maker-name",
  makerX: "maker-x",
  makerType: "maker-type",
  ycBatch: "maker-yc-batch",
  launchYear: "tool-launch-year",
  revenueSourceUrl: "tool-revenue-url",
  linkedinUrl: "tool-linkedin",
  githubUrl: "tool-github",
  youtubeUrl: "tool-youtube",
  discordUrl: "tool-discord",
  instagramUrl: "tool-instagram",
  productHuntUrl: "tool-product-hunt",
  docsUrl: "tool-docs-url",
  platforms: "tool-platforms",
  bestFor: "tool-best-for",
  notFor: "tool-not-for",
  email: "submitter-email",
  consent: "submit-consent",
};

export function SubmitToolForm({ followup }: { followup: SubmitFollowup }) {
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "fallback">("idle");
  const [message, setMessage] = useState("");
  const [mailto, setMailto] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [makerType, setMakerType] = useState("");
  const [share, setShare] = useState<ShareListing | null>(null);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [rank, setRank] = useState<ListingRankView | null>(null);
  const [altchaPayload, setAltchaPayload] = useState("");
  const [captchaUnavailable, setCaptchaUnavailable] = useState(false);
  const [humanReset, setHumanReset] = useState(0);

  const setPayload = useCallback((value: string) => {
    setAltchaPayload(value);
    if (!value) return;
    setErrors((current) => {
      if (!current.altcha) return current;
      const next = { ...current };
      delete next.altcha;
      return next;
    });
  }, []);

  function resetHumanCheck() {
    setAltchaPayload("");
    setCaptchaUnavailable(false);
    setHumanReset((key) => key + 1);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const payload = readForm(new FormData(form));
    const clientCheck = validateSubmission(payload);
    if (!clientCheck.ok) {
      setErrors(clientCheck.errors);
      setStatus("idle");
      setMessage(summarizeFieldErrors(clientCheck.errors));
      focusFirst(clientCheck.errors);
      return;
    }

    setStatus("loading");
    setErrors({});
    setMessage("");
    try {
      const response = await fetch("/api/submit-tool", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ ...payload, altcha: altchaPayload }),
      });
      const json = (await response.json().catch(() => ({}))) as {
        message?: string;
        mailto?: string;
        errors?: FieldErrors;
        url?: string;
        slug?: string;
        code?: string;
      };
      if (json.errors && Object.keys(json.errors).length) {
        setStatus("idle");
        setErrors(json.errors);
        setMessage(summarizeFieldErrors(json.errors));
        focusFirst(json.errors);
        resetHumanCheck();
        return;
      }
      if (!response.ok) {
        setStatus("fallback");
        setMessage(json.message || "We couldn't save this submission.");
        setMailto(json.mailto || submissionMailto(payload));
        resetHumanCheck();
        return;
      }
      setStatus("success");
      setMessage(json.message || SUBMISSION_SUCCESS_MESSAGE);
      const slug = json.slug || slugFromListingUrl(json.url);
      setShare(
        json.url && slug
          ? { name: clientCheck.value.name, tagline: clientCheck.value.tagline, url: json.url, slug }
          : null,
      );
      if (slug) {
        setChecklist(
          checklistFromDraft({
            slug,
            description: clientCheck.value.description,
            startingPrice: clientCheck.value.startingPrice,
            pricingPageUrl: clientCheck.value.pricingPageUrl,
            pricing: clientCheck.value.pricing,
            youtubeUrl: clientCheck.value.youtubeUrl,
            makerX: clientCheck.value.makerX,
            linkedinUrl: clientCheck.value.linkedinUrl,
            githubUrl: clientCheck.value.githubUrl,
            discordUrl: clientCheck.value.discordUrl,
            instagramUrl: clientCheck.value.instagramUrl,
            productHuntUrl: clientCheck.value.productHuntUrl,
          }),
        );
        const view = followup.rankByCategory[clientCheck.value.category];
        setRank(
          view ? { ...view, top3Note: view.top3Note.replaceAll("Your listing", clientCheck.value.name) } : null,
        );
      }
      setMailto("");
      form.reset();
      setMakerType("");
      resetHumanCheck();
    } catch {
      setStatus("fallback");
      setMessage("We couldn't reach the server. Email this submission instead.");
      setMailto(submissionMailto(payload));
    }
  }

  if (status === "success" && share) {
    return (
      <SubmissionShareKit
        message={message}
        share={share}
        checklist={checklist}
        rank={rank}
        reading={followup.reading}
        tools={followup.tools}
        onAnother={() => {
          setStatus("idle");
          setMessage("");
          setShare(null);
          setChecklist([]);
          setRank(null);
          resetHumanCheck();
        }}
      />
    );
  }

  if (status === "success") {
    return (
      <div className="glass rounded-3xl p-6" role="status">
        <p className="kicker">Received</p>
        <p className="mt-3 text-lg leading-relaxed">{message}</p>
        <button
          type="button"
          className="btn-ghost mt-6 px-4 py-2 text-sm"
          onClick={() => {
            setStatus("idle");
            setMessage("");
            resetHumanCheck();
          }}
        >
          Submit another
        </button>
      </div>
    );
  }

  return (
    <form
      className="grid gap-10"
      aria-label="Submit your tool"
      noValidate
      onSubmit={onSubmit}
      onChange={(event) => {
        const target = event.target;
        if (
          !(target instanceof HTMLInputElement) &&
          !(target instanceof HTMLTextAreaElement) &&
          !(target instanceof HTMLSelectElement)
        ) {
          return;
        }
        const name = target.name as SubmissionField;
        if (!name) return;
        setErrors((current) => {
          if (!current[name]) return current;
          const next = { ...current };
          delete next[name];
          return next;
        });
      }}
    >
      <p className="text-sm text-[var(--muted)]">Required fields are marked with an asterisk.</p>
      {message && status !== "fallback" ? (
        <p className="text-sm text-red-800" role="alert">
          {message}
        </p>
      ) : null}
      {status === "fallback" ? (
        <div className="rounded-3xl border border-[var(--stroke)] bg-white p-5" role="alert">
          <p className="kicker">Email it instead</p>
          <p className="mt-3 text-sm leading-relaxed">{message}</p>
          {mailto ? (
            <a className="btn-primary mt-5 px-5 py-3 text-sm" href={mailto}>
              Email this submission
            </a>
          ) : null}
        </div>
      ) : null}

      <fieldset className="grid gap-4 border-0 p-0">
        <legend className="kicker mb-2">Product</legend>
        <Field id={FIELD_IDS.name} label="Tool name" required error={errors.name}>
          <input name="name" required autoComplete="off" maxLength={80} className={inputClass} />
        </Field>
        <Field
          id={FIELD_IDS.website}
          label="Website URL"
          required
          error={errors.website}
          hint="example.com or www.example.com is enough. https:// is added for you."
        >
          <input name="website" type="text" required inputMode="url" autoComplete="url" placeholder="example.com" maxLength={300} className={inputClass} />
        </Field>
        <Field id={FIELD_IDS.tagline} label="One-line tagline" required error={errors.tagline}>
          <input name="tagline" required maxLength={140} className={inputClass} />
        </Field>
        <Field id={FIELD_IDS.description} label="Full description" required error={errors.description}>
          <textarea name="description" required rows={6} maxLength={5000} className={inputClass} />
        </Field>
        <Field id={FIELD_IDS.category} label="Category" required error={errors.category}>
          <select name="category" required defaultValue="" className={inputClass}>
            <option value="">Select a category</option>
            {directoryCategories.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.title}
              </option>
            ))}
          </select>
        </Field>
        <Field id={FIELD_IDS.type} label="Type" error={errors.type} hint="Optional.">
          <select name="type" defaultValue="" className={inputClass}>
            <option value="">Select a type</option>
            {toolTypes.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.title}
              </option>
            ))}
          </select>
        </Field>
      </fieldset>

      <fieldset className="grid gap-4 border-0 p-0">
        <legend className="kicker mb-2">Pricing</legend>
        <Field id={FIELD_IDS.pricing} label="Pricing model" required error={errors.pricing}>
          <select name="pricing" required defaultValue="" className={inputClass}>
            <option value="">Select pricing</option>
            {pricingModels.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.title}
              </option>
            ))}
          </select>
        </Field>
        <Field
          id={FIELD_IDS.startingPrice}
          label="Starting price"
          error={errors.startingPrice}
          hint="Optional. For example, $19/mo."
        >
          <input name="startingPrice" maxLength={60} placeholder="$19/mo" className={inputClass} />
        </Field>
        <Field id={FIELD_IDS.billingPeriod} label="Billing period" error={errors.billingPeriod} hint="Optional.">
          <select name="billingPeriod" defaultValue="" className={inputClass}>
            <option value="">Select a billing period</option>
            {billingPeriods.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.title}
              </option>
            ))}
          </select>
        </Field>
        <Field
          id={FIELD_IDS.pricingPageUrl}
          label="Pricing page URL"
          error={errors.pricingPageUrl}
          hint="Optional. example.com/pricing is fine."
        >
          <input name="pricingPageUrl" type="text" inputMode="url" placeholder="example.com/pricing" maxLength={500} className={inputClass} />
        </Field>
        <Field
          id={FIELD_IDS.revenueSourceUrl}
          label="Public revenue source link"
          error={errors.revenueSourceUrl}
          hint="Optional. A public page such as TrustMRR."
        >
          <input name="revenueSourceUrl" type="text" inputMode="url" placeholder="trustmrr.com/startup/example" maxLength={500} className={inputClass} />
        </Field>
      </fieldset>

      <fieldset className="grid gap-4 border-0 p-0">
        <legend className="kicker mb-2">Logo and maker</legend>
        <Field
          id={FIELD_IDS.logoUrl}
          label="Logo URL"
          error={errors.logoUrl}
          hint="Optional. Paste a public image address. This form does not upload logo files."
        >
          <input name="logoUrl" type="text" inputMode="url" placeholder="example.com/logo.png" maxLength={500} className={inputClass} />
        </Field>
        <Field id={FIELD_IDS.makerName} label="Founder or maker name" error={errors.makerName}>
          <input name="makerName" autoComplete="name" maxLength={80} className={inputClass} />
        </Field>
        <Field id={FIELD_IDS.makerType} label="Maker type" error={errors.makerType}>
          <select
            name="makerType"
            defaultValue=""
            className={inputClass}
            onChange={(event) => setMakerType(event.target.value)}
          >
            <option value="">Select a maker type</option>
            {makerTypes.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.title}
              </option>
            ))}
          </select>
        </Field>
        {makerType === "yc" ? (
          <Field id={FIELD_IDS.ycBatch} label="YC batch" required error={errors.ycBatch} hint="For example, W26 or S25.">
            <input name="ycBatch" required maxLength={20} className={inputClass} />
          </Field>
        ) : (
          <input type="hidden" name="ycBatch" defaultValue="" />
        )}
        <Field id={FIELD_IDS.launchYear} label="Launch year" error={errors.launchYear}>
          <input name="launchYear" inputMode="numeric" min={1990} max={2100} className={inputClass} />
        </Field>
      </fieldset>

      <fieldset className="grid gap-4 border-0 p-0">
        <legend className="kicker mb-2">Fit &amp; platforms</legend>
        <p className="text-sm text-[var(--muted)]">
          Optional. These feed the listing template (FAQ, facts, and “best for”) that AI answers and Google read.
        </p>
        <Field
          id={FIELD_IDS.bestFor}
          label="Best for"
          error={errors.bestFor}
          hint="One line. Who should pick this tool."
        >
          <input
            name="bestFor"
            maxLength={160}
            placeholder="Builders who need an API-first coding agent"
            className={inputClass}
          />
        </Field>
        <Field
          id={FIELD_IDS.notFor}
          label="Not for"
          error={errors.notFor}
          hint="One line. Who should skip it."
        >
          <input
            name="notFor"
            maxLength={160}
            placeholder="Teams that only want a chat UI"
            className={inputClass}
          />
        </Field>
        <Field id={FIELD_IDS.docsUrl} label="Docs URL" error={errors.docsUrl}>
          <input
            name="docsUrl"
            type="text"
            inputMode="url"
            placeholder="docs.example.com"
            maxLength={500}
            className={inputClass}
          />
        </Field>
        <div className="grid gap-2">
          <p className="text-sm font-medium" id={`${FIELD_IDS.platforms}-label`}>
            Platforms
          </p>
          <p className="text-xs text-[var(--muted)]">Check what ships today. Used for MCP/API FAQ answers.</p>
          <div className="flex flex-wrap gap-3" role="group" aria-labelledby={`${FIELD_IDS.platforms}-label`}>
            {listingPlatforms.map((platform) => (
              <label key={platform.slug} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  name="platforms"
                  value={platform.slug}
                  className="h-4 w-4 accent-[#285e60]"
                />
                {platform.title}
              </label>
            ))}
          </div>
          {errors.platforms ? <p className="text-sm text-red-800">{errors.platforms}</p> : null}
        </div>
      </fieldset>

      <fieldset className="grid gap-4 border-0 p-0">
        <legend className="kicker mb-2">Social links</legend>
        <p className="text-sm text-[var(--muted)]">All optional. Leave any of them blank.</p>
        <Field id={FIELD_IDS.makerX} label="X" error={errors.makerX} hint="Handle with or without @, or an x.com link.">
          <input name="makerX" maxLength={80} autoComplete="off" placeholder="@handle" className={inputClass} />
        </Field>
        <Field id={FIELD_IDS.linkedinUrl} label="LinkedIn" error={errors.linkedinUrl}>
          <input name="linkedinUrl" type="text" inputMode="url" placeholder="linkedin.com/in/name" maxLength={500} className={inputClass} />
        </Field>
        <Field id={FIELD_IDS.githubUrl} label="GitHub" error={errors.githubUrl}>
          <input name="githubUrl" type="text" inputMode="url" placeholder="github.com/name" maxLength={500} className={inputClass} />
        </Field>
        <Field id={FIELD_IDS.youtubeUrl} label="YouTube" error={errors.youtubeUrl}>
          <input name="youtubeUrl" type="text" inputMode="url" placeholder="youtube.com/@name" maxLength={500} className={inputClass} />
        </Field>
        <Field id={FIELD_IDS.discordUrl} label="Discord" error={errors.discordUrl}>
          <input name="discordUrl" type="text" inputMode="url" placeholder="discord.gg/invite" maxLength={500} className={inputClass} />
        </Field>
        <Field id={FIELD_IDS.instagramUrl} label="Instagram" error={errors.instagramUrl}>
          <input name="instagramUrl" type="text" inputMode="url" placeholder="instagram.com/name" maxLength={500} className={inputClass} />
        </Field>
        <Field id={FIELD_IDS.productHuntUrl} label="Product Hunt" error={errors.productHuntUrl}>
          <input name="productHuntUrl" type="text" inputMode="url" placeholder="producthunt.com/products/name" maxLength={500} className={inputClass} />
        </Field>
      </fieldset>

      <fieldset className="grid gap-4 border-0 p-0">
        <legend className="kicker mb-2">Contact</legend>
        <Field
          id={FIELD_IDS.email}
          label="Email"
          required
          error={errors.email}
          hint="Required so we can contact you. It is not shown on the directory page."
        >
          <input name="email" type="email" required autoComplete="email" maxLength={254} className={inputClass} />
        </Field>
        <div className="grid gap-1.5">
          <label htmlFor={FIELD_IDS.consent} className="flex items-start gap-3 text-sm leading-relaxed">
            <input
              id={FIELD_IDS.consent}
              name="consent"
              type="checkbox"
              required
              aria-invalid={errors.consent ? true : undefined}
              aria-describedby={errors.consent ? `${FIELD_IDS.consent}-error` : undefined}
              className="mt-1 h-4 w-4 accent-[#285e60]"
            />
            <span>
              I confirm this information is accurate and I am allowed to submit it.
              <span className="text-[var(--gold)]" aria-hidden="true">
                {" "}
                *
              </span>
              <span className="sr-only"> required</span>
            </span>
          </label>
          {errors.consent ? (
            <p id={`${FIELD_IDS.consent}-error`} className="text-sm text-red-800">
              {errors.consent}
            </p>
          ) : null}
        </div>
      </fieldset>

      <HumanCheck
        key={humanReset}
        error={errors.altcha}
        onPayload={setPayload}
        onUnavailable={setCaptchaUnavailable}
      />

      <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
        <label htmlFor="hp-field">Leave this blank</label>
        <input
          id="hp-field"
          name={HONEYPOT_FIELD}
          type="text"
          tabIndex={-1}
          autoComplete="off"
          defaultValue=""
        />
      </div>

      <button
        type="submit"
        disabled={status === "loading" || (!captchaUnavailable && !altchaPayload)}
        className="btn-primary justify-self-start px-6 py-3 text-sm disabled:cursor-not-allowed disabled:opacity-60"
      >
        {status === "loading" ? "Sending…" : "Submit your tool"}
      </button>
    </form>
  );
}

function Field({
  id,
  label,
  required,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactElement<ControlProps>;
}) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
        {required ? (
          <>
            <span aria-hidden="true" className="text-[var(--gold)]">
              {" "}
              *
            </span>
            <span className="sr-only"> required</span>
          </>
        ) : null}
      </label>
      {cloneElement(children, {
        id,
        className: `${children.props.className ?? ""} ${error ? "border-red-800" : ""}`.trim(),
        "aria-describedby": describedBy,
        "aria-invalid": error ? true : undefined,
        "aria-required": required ? true : undefined,
      })}
      {hint ? (
        <p id={hintId} className="text-xs leading-relaxed text-[var(--muted)]">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-sm text-red-800">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function readForm(form: FormData): Record<string, string | boolean | string[]> {
  const value = (key: string) => {
    const raw = form.get(key);
    return typeof raw === "string" ? raw : "";
  };
  return {
    name: value("name"),
    website: value("website"),
    tagline: value("tagline"),
    description: value("description"),
    category: value("category"),
    type: value("type"),
    pricing: value("pricing"),
    startingPrice: value("startingPrice"),
    billingPeriod: value("billingPeriod"),
    pricingPageUrl: value("pricingPageUrl"),
    logoUrl: value("logoUrl"),
    makerName: value("makerName"),
    makerX: value("makerX"),
    makerType: value("makerType"),
    ycBatch: value("ycBatch"),
    launchYear: value("launchYear"),
    revenueSourceUrl: value("revenueSourceUrl"),
    linkedinUrl: value("linkedinUrl"),
    githubUrl: value("githubUrl"),
    youtubeUrl: value("youtubeUrl"),
    discordUrl: value("discordUrl"),
    instagramUrl: value("instagramUrl"),
    productHuntUrl: value("productHuntUrl"),
    docsUrl: value("docsUrl"),
    platforms: form.getAll("platforms").flatMap((item) => (typeof item === "string" ? [item] : [])),
    bestFor: value("bestFor"),
    notFor: value("notFor"),
    email: value("email"),
    consent: form.get("consent") === "on",
    [HONEYPOT_FIELD]: value(HONEYPOT_FIELD),
  };
}

function focusFirst(fieldErrors: FieldErrors) {
  const first = (Object.keys(FIELD_IDS) as SubmissionField[]).find((key) => fieldErrors[key]);
  if (first) {
    document.getElementById(FIELD_IDS[first])?.focus();
    return;
  }
  if (!fieldErrors.altcha) return;
  const widget = document.getElementById("human-check");
  const checkbox = widget?.shadowRoot?.querySelector<HTMLElement>("input[type='checkbox'], button");
  (checkbox ?? widget)?.focus();
}

function slugFromListingUrl(url?: string) {
  if (!url) return "";
  try {
    const slug = new URL(url).pathname.split("/").filter(Boolean).pop() || "";
    return slug === "directory" ? "" : slug;
  } catch {
    return "";
  }
}
