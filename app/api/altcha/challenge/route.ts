import { NextResponse } from "next/server";
import { createAltchaChallenge } from "@/lib/altcha";
import { takeChallengeLimit } from "@/lib/rate-limit";
import { SUBMISSION_UNAVAILABLE_MESSAGE } from "@/lib/submissions";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const limit = takeChallengeLimit(`altcha:${clientIp(request)}`);
  if (!limit.ok) {
    return NextResponse.json(
      { message: "Too many human checks from this network. Wait a bit, or email the desk." },
      { status: 429, headers: { "Cache-Control": "no-store", "Retry-After": String(limit.retryAfterSec) } },
    );
  }
  try {
    const challenge = await createAltchaChallenge();
    if (!challenge) return unavailable();
    return NextResponse.json(challenge, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    console.error("[altcha] challenge failed");
    return NextResponse.json(
      { message: "The human check could not be started." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}

function unavailable() {
  return NextResponse.json(
    { ok: false, code: "unconfigured", message: SUBMISSION_UNAVAILABLE_MESSAGE },
    { status: 503, headers: { "Cache-Control": "no-store" } },
  );
}

function clientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}
