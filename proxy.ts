import { NextResponse } from "next/server";

export function proxy() {
  return new NextResponse("Gone. Directory comparison pages were removed.", {
    status: 410,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400, s-maxage=31536000",
      "X-Robots-Tag": "noindex",
    },
  });
}

export const config = {
  matcher: ["/directory/compare", "/directory/compare/:path*"],
};
