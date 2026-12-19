import type { NextConfig } from "next";

const badgeCache = "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400";

const nextConfig: NextConfig = {
  // Content is file-based and SEO-first. Keep the classic App Router
  // model so filter/search params and markdown pages stay straightforward.
  cacheComponents: false,
  // tiktoken loads a WASM file from its package. Keep it on Node's loader.
  serverExternalPackages: ["tiktoken", "@modelcontextprotocol/server", "mcp-handler"],
  experimental: {
    // Parallel SSG — default can collapse to 1 worker in constrained CI shells.
    cpus: 8,
    staticGenerationMaxConcurrency: 8,
    staticGenerationMinPagesPerWorker: 25,
  },
  async headers() {
    const headers = [
      { key: "Cache-Control", value: badgeCache },
      { key: "X-Content-Type-Options", value: "nosniff" },
    ];
    return [
      { source: "/badge/:file.svg", headers },
      { source: "/badge/:slug/:variant.svg", headers },
    ];
  },
  async redirects() {
    return [
      {
        source: "/for/kids",
        destination: "/blog",
        statusCode: 301,
      },
      {
        source: "/directory/tag/kids",
        destination: "/topics/education",
        statusCode: 301,
      },
      {
        source: "/directory/submit",
        destination: "/submit",
        permanent: true,
      },
      {
        source: "/reports/YWktc2hvcH",
        destination: "/reports/ai-shopping-agents-next-6-months",
        statusCode: 308,
      },
      {
        source: "/directory/stalkr-ai",
        destination: "/directory/stalkr",
        statusCode: 308,
      },
      {
        source: "/newsletter",
        destination: "/",
        statusCode: 308,
      },
      {
        source: "/newsletter/:path*",
        destination: "/",
        statusCode: 308,
      },
      {
        source: "/directory/compare",
        destination: "/directory",
        statusCode: 308,
      },
      {
        source: "/directory/compare/:slug*",
        destination: "/directory",
        statusCode: 308,
      },
      {
        source: "/trackers/github-stars",
        destination: "/trackers/stars",
        statusCode: 301,
      },
      {
        source: "/trackers/framework-github-stars",
        destination: "/trackers/stars",
        statusCode: 301,
      },
      {
        source: "/trackers/stars/agno",
        destination: "/trackers/stars",
        statusCode: 301,
      },
      {
        source: "/trackers/stars/microsoft-agent-framework",
        destination: "/trackers/stars/autogen",
        statusCode: 301,
      },
      {
        source: "/trackers/stars/openai-agents-sdk",
        destination: "/trackers/stars/openai-agents",
        statusCode: 301,
      },
      {
        source: "/trackers/stars/pydantic-ai",
        destination: "/trackers/stars",
        statusCode: 301,
      },
      {
        source: "/directory/unrust",
        destination: "/directory",
        statusCode: 301,
      },
      {
        source: "/directory/list-matcher",
        destination: "/directory/category/productivity",
        statusCode: 301,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "aiagentsinfo.com" }],
        destination: "https://www.aiagentsinfo.com/:path*",
        permanent: true,
      },
    ];
  },
  turbopack: {
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
