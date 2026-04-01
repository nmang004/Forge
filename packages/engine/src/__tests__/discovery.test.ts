import { describe, it, expect } from "vitest";
import { discoverAndFilter } from "../discovery.js";
import type { SitemapFetcher } from "../utils/sitemap-parser.js";

const MIXED_SITEMAP = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://example.com/</loc></url>
  <url><loc>https://example.com/services/pest-control/</loc></url>
  <url><loc>https://example.com/services/termite-treatment/</loc></url>
  <url><loc>https://example.com/service-areas/phoenix/</loc></url>
  <url><loc>https://example.com/service-areas/miami/</loc></url>
  <url><loc>https://example.com/blog/pest-tips/</loc></url>
  <url><loc>https://example.com/blog/summer-bugs/</loc></url>
  <url><loc>https://example.com/blog/category/tips/</loc></url>
  <url><loc>https://example.com/privacy-policy/</loc></url>
  <url><loc>https://example.com/terms-of-service/</loc></url>
  <url><loc>https://example.com/about/</loc></url>
  <url><loc>https://example.com/contact/</loc></url>
</urlset>`;

function createMockFetcher(
  responses: Record<string, { status: number; text: string; ok: boolean }>
): SitemapFetcher {
  return async (url: string) => {
    const resp = responses[url];
    if (!resp) {
      return { status: 404, text: "Not Found", ok: false };
    }
    return resp;
  };
}

describe("discoverAndFilter", () => {
  it("parses sitemap and filters utility URLs (blog is now classified)", async () => {
    const fetcher = createMockFetcher({
      "https://example.com/sitemap.xml": {
        status: 200,
        text: MIXED_SITEMAP,
        ok: true,
      },
    });

    const result = await discoverAndFilter(
      { url: "https://example.com/sitemap.xml" },
      {},
      fetcher
    );

    // Total discovered: 12 unique URLs
    expect(result.sitemapResult.urls).toHaveLength(12);

    // privacy-policy (1) + terms-of-service (1) + /blog/category/tips (1 via /category/) = 3 excluded
    // blog post URLs themselves are no longer excluded
    expect(result.filterResult.totalExcluded).toBe(3);

    // 12 - 3 = 9 actionable
    expect(result.actionableUrls).toHaveLength(9);

    // Verify actionable URLs include services and service areas
    expect(result.actionableUrls).toContain(
      "https://example.com/services/pest-control"
    );
    expect(result.actionableUrls).toContain(
      "https://example.com/service-areas/phoenix"
    );

    // Verify blog URLs are now actionable (classified as BLOG_POST)
    expect(result.actionableUrls).toContain(
      "https://example.com/blog/pest-tips"
    );
  });

  it("produces FilteringSummary matching JobMeta shape", async () => {
    const fetcher = createMockFetcher({
      "https://example.com/sitemap.xml": {
        status: 200,
        text: MIXED_SITEMAP,
        ok: true,
      },
    });

    const result = await discoverAndFilter(
      { url: "https://example.com/sitemap.xml" },
      {},
      fetcher
    );

    const summary = result.filteringSummary;

    // Must have all FilteringSummary fields
    expect(summary).toHaveProperty("totalFound");
    expect(summary).toHaveProperty("excludedByPattern");
    expect(summary).toHaveProperty("actionable");

    expect(typeof summary.totalFound).toBe("number");
    expect(typeof summary.actionable).toBe("number");
    expect(typeof summary.excludedByPattern).toBe("object");

    expect(summary.totalFound).toBe(12);
    expect(summary.actionable).toBe(9);
    expect(summary.totalFound - summary.actionable).toBe(
      Object.values(summary.excludedByPattern).reduce((a, b) => a + b, 0)
    );
  });

  it("works with custom exclusion patterns", async () => {
    const fetcher = createMockFetcher({
      "https://example.com/sitemap.xml": {
        status: 200,
        text: MIXED_SITEMAP,
        ok: true,
      },
    });

    const result = await discoverAndFilter(
      { url: "https://example.com/sitemap.xml" },
      { patterns: ["/about", "/contact"], useDefaults: false },
      fetcher
    );

    // Only /about and /contact excluded
    expect(result.filterResult.totalExcluded).toBe(2);
    expect(result.actionableUrls).toHaveLength(10);
  });
});
