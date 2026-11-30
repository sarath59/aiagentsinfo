/**
 * Desk checks layered on a community submission.
 * Facts here are copied from the product's own site. Prices that were not on
 * those pages are not filled in.
 */

export type ListingSource = {
  href: string;
  label: string;
};

export type ListingFaq = {
  question: string;
  answer: string;
  sources: ListingSource[];
};

export type ListingSupplement = {
  checkedOn: string;
  introNote: string;
  pricingNote: string;
  faq: ListingFaq[];
  relatedSlugs: string[];
};

const HOME = "https://freegen.video/";
const TERMS = "https://freegen.video/terms";
const PRIVACY = "https://freegen.video/privacy";

const CURSOR_PRICING = "https://cursor.com/pricing";
const CURSOR_DOCS = "https://cursor.com/docs/models-and-pricing";
const CLAUDE_CODE = "https://claude.com/product/claude-code";
const CREWAI = "https://crewai.com";
const ELEVEN = "https://elevenlabs.io";
const ELEVEN_CAMPAIGNS = "https://elevenlabs.io/docs/eleven-agents/phone-numbers/campaigns";
const LANGCHAIN = "https://www.langchain.com";

const supplements: Record<string, ListingSupplement> = {
  cursor: {
    checkedOn: "2026-11-09",
    introNote:
      "Desk listing. Plan names and dollar prices below were copied from Cursor’s pricing page and models docs on November 9, 2026. This desk has not scored the product.",
    pricingNote:
      "On November 9, 2026, cursor.com/pricing listed Free $0, Plus $8/mo ($80/yr), Premium $30/mo ($300/yr), Super $100/mo ($1,000/yr), Ultra $200/mo ($2,000/yr). Teams seats $30 / $100 / $200. Third-party models are not included in the monthly sticker on Plus.",
    relatedSlugs: ["claude-code", "codex", "github-copilot", "devin", "aider", "cline"],
    faq: [
      {
        question: "What is Cursor?",
        answer:
          "Cursor is Anysphere’s code editor with an agent that can edit a repository. New customers buy it inside The X Subscription shared with Grok, rather than as a separate Cursor-only plan, per the listing checked November 9, 2026.",
        sources: [
          { href: "https://cursor.com", label: "Cursor homepage" },
          { href: CURSOR_DOCS, label: "Cursor models and pricing docs" },
        ],
      },
      {
        question: "How much does Cursor cost?",
        answer:
          "List prices checked November 9, 2026: Free $0; Plus $8 a month; Premium $30; Super $100; Ultra $200. Annual prices are $80, $300, $1,000, and $2,000. Confirm tax and third-party model meters on the vendor site.",
        sources: [{ href: CURSOR_PRICING, label: "Cursor pricing" }],
      },
      {
        question: "Is Cursor free?",
        answer:
          "Yes, a Free plan at $0 is listed. Paid Plus and above add usage pools and, from Premium up, third-party models at API list price. Limits change — recheck cursor.com/pricing.",
        sources: [{ href: CURSOR_PRICING, label: "Cursor pricing" }],
      },
    ],
  },
  "claude-code": {
    checkedOn: "2026-11-07",
    introNote:
      "Desk listing. Surfaces and plan inclusion were read from Anthropic’s Claude Code product page on November 7, 2026. This desk has not scored the product.",
    pricingNote:
      "Claude Code is not on Free ($0). It is included on Pro ($20/mo or $17/mo annual), Max ($100/mo), and Ultra ($200/mo), sharing Claude’s usage pool. Console use is API-metered. Enterprise is $20/seat/mo plus usage when billed annually, per the listing.",
    relatedSlugs: ["codex", "cursor", "github-copilot", "devin", "aider"],
    faq: [
      {
        question: "What is Claude Code?",
        answer:
          "Claude Code is Anthropic’s coding agent for the terminal, editors, web, mobile, GitHub, and Slack. It can explain a codebase, write code, run tests, and open pull requests. Claude Duet is a separate proactive agent, not a Claude Code mode.",
        sources: [{ href: CLAUDE_CODE, label: "Claude Code product page" }],
      },
      {
        question: "How much does Claude Code cost?",
        answer:
          "It is bundled with Claude Pro, Max, and Ultra plans (and Team/Enterprise paths described on the product page). Free does not include it. Console accounts pay API rates. See the listing pricing summary for the November 7, 2026 read.",
        sources: [{ href: CLAUDE_CODE, label: "Claude Code product page" }],
      },
      {
        question: "How is Claude Code different from Codex?",
        answer:
          "Claude Code is Anthropic’s agent; Codex is OpenAI’s. Surfaces, plan bundling, and list prices differ. This site’s separate pricing guide compares stickers — it is not a quality ranking.",
        sources: [{ href: CLAUDE_CODE, label: "Claude Code product page" }],
      },
    ],
  },
  crewai: {
    checkedOn: "2026-11-14",
    introNote:
      "Desk listing for a multi-agent framework. Cloud plan names below follow the vendor pricing page cited on the listing; the open-source licence on GitHub is MIT per the listing note.",
    pricingNote:
      "Cloud Basic is listed free with 50 workflow executions a month; Enterprise is custom. The open-source framework licence on GitHub is MIT. Confirm current cloud limits on crewai.com.",
    relatedSlugs: ["langchain", "pydantic-ai", "smolagents", "openai-agents-sdk", "google-adk"],
    faq: [
      {
        question: "What is CrewAI?",
        answer:
          "CrewAI is a framework for role-based multi-agent workflows, with open-source libraries and a commercial platform. Multi-agent in marketing copy often means multiple roles, not multiple companies — read the docs for the execution model.",
        sources: [{ href: CREWAI, label: "CrewAI site" }],
      },
      {
        question: "Is CrewAI free?",
        answer:
          "The open-source framework is MIT-licensed. The cloud Basic tier is described as free with a monthly execution cap; paid Enterprise is custom. Confirm on the vendor pricing page.",
        sources: [{ href: CREWAI, label: "CrewAI site" }],
      },
      {
        question: "Who is CrewAI for?",
        answer:
          "Builders who want role and crew abstractions for multi-agent runs. It is not a finished end-user agent product by itself.",
        sources: [{ href: CREWAI, label: "CrewAI site" }],
      },
    ],
  },
  elevenlabs: {
    checkedOn: "2026-11-12",
    introNote:
      "Desk listing. Plan stickers were last checked November 3, 2026; Campaign Manager notes use the November 9–10, 2026 announcement and docs. Voice products carry consent risks this desk does not evaluate.",
    pricingNote:
      "Monthly stickers checked November 3, 2026: Free $0 (10k credits); Starter $1 then $6 (30k); Creator $11 then $22 (121k); Pro $99 (600k); Scale $299 (1.8M); Business $990 (6M); Enterprise custom. Campaign Manager docs did not list a separate fee on November 10, 2026.",
    relatedSlugs: ["cartesia", "superwhisper", "glossa", "voicedocket"],
    faq: [
      {
        question: "What is ElevenLabs?",
        answer:
          "ElevenLabs sells speech and voice-agent products, including text-to-speech APIs and ElevenAgents. Campaign Manager (announced November 9, 2026) runs outbound contacts until a named outcome.",
        sources: [
          { href: ELEVEN, label: "ElevenLabs site" },
          { href: ELEVEN_CAMPAIGNS, label: "Campaigns docs" },
        ],
      },
      {
        question: "How much does ElevenLabs cost?",
        answer:
          "Credit-based plans from Free at $0 through Business at $990 a month were listed on November 3, 2026. Confirm current credit packs and any Campaign Manager fees on the vendor site.",
        sources: [{ href: ELEVEN, label: "ElevenLabs site" }],
      },
      {
        question: "What is ElevenAgents Campaign Manager?",
        answer:
          "A November 9, 2026 ElevenAgents feature that takes a contact list and outcome, then retries inside calling windows you set. Docs read November 10 list attempt caps and channels (phone voice, WhatsApp voice/text).",
        sources: [{ href: ELEVEN_CAMPAIGNS, label: "Campaigns docs" }],
      },
    ],
  },
  langchain: {
    checkedOn: "2026-11-14",
    introNote:
      "Desk listing. Framework vs LangSmith packaging follows langchain.com; LangSmith seat prices below are from the listing’s November 14, 2026 pricing summary.",
    pricingNote:
      "The framework is open source. LangSmith Developer $0/seat then pay-as-you-go (up to 5,000 base traces/mo); Plus $39/seat then pay-as-you-go (up to 10,000 base traces/mo); Enterprise custom. One LangChain Standard Unit listed at $1.",
    relatedSlugs: ["crewai", "pydantic-ai", "smolagents", "openai-agents-sdk", "google-adk"],
    faq: [
      {
        question: "What is LangChain?",
        answer:
          "LangChain is an open-source framework and commercial platform (including LangSmith) for composing language-model applications and agents. A framework is not a finished agent product.",
        sources: [{ href: LANGCHAIN, label: "LangChain site" }],
      },
      {
        question: "How much does LangSmith cost?",
        answer:
          "Per the listing checked November 14, 2026: Developer is $0 per seat with usage; Plus is $39 per seat with higher trace allowances; Enterprise is custom. Confirm on langchain.com.",
        sources: [{ href: LANGCHAIN, label: "LangChain site" }],
      },
      {
        question: "Is LangChain free?",
        answer:
          "The open-source libraries are free to use under their licences. Hosted LangSmith has a free Developer seat tier with usage meters, then paid Plus and Enterprise.",
        sources: [{ href: LANGCHAIN, label: "LangChain site" }],
      },
    ],
  },
  freegenvideo: {
    checkedOn: "2026-11-14",
    introNote:
      "Community submission. The description was checked against the official site on November 14, 2026, using the homepage, the terms, and the privacy policy. This desk has not scored it.",
    pricingNote:
      "The one-video daily allowance was read on the homepage on November 14, 2026. freegen.video/pricing returned HTTP 404 that day. The terms describe credits and subscriptions and do not list a dollar price.",
    relatedSlugs: ["runway", "pika", "revid", "storyshort", "heygen", "speel", "motionfly"],
    faq: [
      {
        question: "What is FreeGenVideo?",
        answer:
          "FreeGenVideo is a browser AI video generator. Its homepage says it creates a video from a written prompt, or from a starting image plus a prompt, and that you can use it online with no sign-up and no app to install.",
        sources: [{ href: HOME, label: "FreeGenVideo homepage" }],
      },
      {
        question: "Is FreeGenVideo free?",
        answer:
          "The homepage says you can generate one free video per day, and that the allowance resets at 00:00 UTC. When free guest generation is available, that page says you can create without registering or logging in. The generator markup on November 14, 2026 showed Collart Video General, 540P or 720P, and 5 seconds. freegen.video/pricing returned HTTP 404. The terms describe credits and subscriptions, with prices shown before checkout, and do not print a dollar amount.",
        sources: [
          { href: HOME, label: "FreeGenVideo homepage" },
          { href: TERMS, label: "Terms of Service" },
          { href: PRIVACY, label: "Privacy Policy" },
        ],
      },
      {
        question: "What does FreeGenVideo do?",
        answer:
          "You describe a scene and the motion, or you upload a PNG, JPG, or WebP image up to 5 MB as a start frame and describe how it should move. A second image can be an end frame; the page labels that option 540P and 5 seconds. You then preview and download. The homepage lists social clips, story and animation ideas, and product concepts. Output options follow the current model. The example clips are credited to Seedance 2.0. The FAQ says a result will not always match the prompt, and that generated videos are private by default.",
        sources: [{ href: HOME, label: "FreeGenVideo homepage" }],
      },
    ],
  },
};

export function listingSupplement(slug: string) {
  return supplements[slug] ?? null;
}

/** Plain answer for FAQPage JSON-LD. The visible FAQ links the same sources. */
export function listingFaqText(item: ListingFaq) {
  if (!item.sources.length) return item.answer;
  const sources = item.sources.map((source) => `${source.label} (${source.href})`).join("; ");
  return `${item.answer} Source: ${sources}.`;
}
