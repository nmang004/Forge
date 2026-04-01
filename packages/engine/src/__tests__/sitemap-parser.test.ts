import { describe, it, expect } from "vitest";
import {
  parseSitemap,
  isSitemapIndex,
  type SitemapFetcher,
} from "../utils/sitemap-parser.js";

// ---------------------------------------------------------------------------
// Fixture XML
// ---------------------------------------------------------------------------

const URLSET_XML = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://example.com/</loc></url>
  <url><loc>https://example.com/services/pest-control/</loc></url>
  <url><loc>https://example.com/services/termite-treatment/</loc></url>
  <url><loc>https://example.com/about/</loc></url>
</urlset>`;

const SITEMAP_INDEX_XML = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap><loc>https://example.com/sitemap-pages.xml</loc></sitemap>
  <sitemap><loc>https://example.com/sitemap-blog.xml</loc></sitemap>
  <sitemap><loc>https://example.com/sitemap-services.xml</loc></sitemap>
</sitemapindex>`;

const CHILD_PAGES_XML = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://example.com/</loc></url>
  <url><loc>https://example.com/about/</loc></url>
</urlset>`;

const CHILD_BLOG_XML = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://example.com/blog/post-1/</loc></url>
  <url><loc>https://example.com/blog/post-2/</loc></url>
</urlset>`;

const CHILD_SERVICES_XML = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://example.com/services/plumbing/</loc></url>
  <url><loc>https://example.com/services/hvac/</loc></url>
</urlset>`;

const ROBOTS_TXT = `User-agent: *
Disallow: /wp-admin/

Sitemap: https://example.com/custom-sitemap.xml`;

// ---------------------------------------------------------------------------
// Mock fetcher factory
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("isSitemapIndex", () => {
  it("returns true for sitemap index XML", () => {
    expect(isSitemapIndex(SITEMAP_INDEX_XML)).toBe(true);
  });

  it("returns false for standard urlset XML", () => {
    expect(isSitemapIndex(URLSET_XML)).toBe(false);
  });
});

describe("parseSitemap", () => {
  it("parses a standard urlset sitemap from a full URL", async () => {
    const fetcher = createMockFetcher({
      "https://example.com/sitemap.xml": {
        status: 200,
        text: URLSET_XML,
        ok: true,
      },
    });

    const result = await parseSitemap(
      { url: "https://example.com/sitemap.xml" },
      fetcher
    );

    expect(result.urls).toHaveLength(4);
    expect(result.sitemapUrl).toBe("https://example.com/sitemap.xml");
    expect(result.childSitemapsFound).toBe(0);
    expect(result.errors).toHaveLength(0);
  });

  it("auto-discovers sitemap from full website URL", async () => {
    const fetcher = createMockFetcher({
      "https://example.com/sitemap.xml": {
        status: 200,
        text: URLSET_XML,
        ok: true,
      },
    });

    const result = await parseSitemap(
      { url: "https://www.example.com/" },
      fetcher
    );

    expect(result.urls.length).toBeGreaterThan(0);
    expect(result.sitemapUrl).toBe("https://example.com/sitemap.xml");
  });

  it("discovers sitemap.xml from bare domain", async () => {
    const fetcher = createMockFetcher({
      "https://example.com/sitemap.xml": {
        status: 200,
        text: URLSET_XML,
        ok: true,
      },
    });

    const result = await parseSitemap({ url: "example.com" }, fetcher);

    expect(result.urls.length).toBeGreaterThan(0);
    expect(result.sitemapUrl).toBe("https://example.com/sitemap.xml");
  });

  it("tries sitemap_index.xml when sitemap.xml fails", async () => {
    const fetcher = createMockFetcher({
      "https://example.com/sitemap_index.xml": {
        status: 200,
        text: URLSET_XML,
        ok: true,
      },
    });

    const result = await parseSitemap({ url: "example.com" }, fetcher);
    expect(result.sitemapUrl).toBe(
      "https://example.com/sitemap_index.xml"
    );
    expect(result.urls.length).toBeGreaterThan(0);
  });

  it("parses sitemap index with child sitemaps", async () => {
    const fetcher = createMockFetcher({
      "https://example.com/sitemap.xml": {
        status: 200,
        text: SITEMAP_INDEX_XML,
        ok: true,
      },
      "https://example.com/sitemap-pages.xml": {
        status: 200,
        text: CHILD_PAGES_XML,
        ok: true,
      },
      "https://example.com/sitemap-blog.xml": {
        status: 200,
        text: CHILD_BLOG_XML,
        ok: true,
      },
      "https://example.com/sitemap-services.xml": {
        status: 200,
        text: CHILD_SERVICES_XML,
        ok: true,
      },
    });

    const result = await parseSitemap(
      { url: "https://example.com/sitemap.xml" },
      fetcher
    );

    expect(result.childSitemapsFound).toBe(3);
    expect(result.childSitemapsFailed).toBe(0);
    // 2 pages + 2 blog + 2 services = 6 unique URLs
    expect(result.urls.length).toBe(6);
  });

  it("deduplicates URLs after normalization", async () => {
    const dupeXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://example.com/services/pest-control/</loc></url>
  <url><loc>https://EXAMPLE.COM/services/pest-control</loc></url>
  <url><loc>https://example.com/services/pest-control/?utm_source=google</loc></url>
</urlset>`;

    const fetcher = createMockFetcher({
      "https://example.com/sitemap.xml": {
        status: 200,
        text: dupeXml,
        ok: true,
      },
    });

    const result = await parseSitemap(
      { url: "https://example.com/sitemap.xml" },
      fetcher
    );
    expect(result.urls).toHaveLength(1);
  });

  it("handles failed child sitemaps gracefully", async () => {
    const fetcher = createMockFetcher({
      "https://example.com/sitemap.xml": {
        status: 200,
        text: SITEMAP_INDEX_XML,
        ok: true,
      },
      "https://example.com/sitemap-pages.xml": {
        status: 200,
        text: CHILD_PAGES_XML,
        ok: true,
      },
      // sitemap-blog.xml returns 404
      "https://example.com/sitemap-blog.xml": {
        status: 404,
        text: "Not Found",
        ok: false,
      },
      "https://example.com/sitemap-services.xml": {
        status: 200,
        text: CHILD_SERVICES_XML,
        ok: true,
      },
    });

    const result = await parseSitemap(
      { url: "https://example.com/sitemap.xml" },
      fetcher
    );

    expect(result.childSitemapsFound).toBe(3);
    expect(result.childSitemapsFailed).toBe(1);
    // Only pages + services succeed = 4 URLs
    expect(result.urls.length).toBe(4);
    expect(result.errors.some((e) => e.code === "not_found")).toBe(true);
  });

  it("handles network errors on fetcher", async () => {
    const fetcher: SitemapFetcher = async () => {
      throw new Error("Network timeout");
    };

    const result = await parseSitemap(
      { url: "https://example.com/sitemap.xml" },
      fetcher
    );

    expect(result.urls).toHaveLength(0);
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.errors[0].code).toBe("network_error");
  });

  it("respects maxUrls safety ceiling (urlset)", async () => {
    const fetcher = createMockFetcher({
      "https://example.com/sitemap.xml": {
        status: 200,
        text: URLSET_XML,
        ok: true,
      },
    });

    const result = await parseSitemap(
      { url: "https://example.com/sitemap.xml", maxUrls: 2 },
      fetcher
    );

    expect(result.urls.length).toBe(2);
    expect(result.errors.some((e) => e.code === "too_large")).toBe(true);
  });

  it("respects maxUrls safety ceiling (sitemap index)", async () => {
    const fetcher = createMockFetcher({
      "https://example.com/sitemap.xml": {
        status: 200,
        text: SITEMAP_INDEX_XML,
        ok: true,
      },
      "https://example.com/sitemap-pages.xml": {
        status: 200,
        text: CHILD_PAGES_XML,
        ok: true,
      },
      "https://example.com/sitemap-blog.xml": {
        status: 200,
        text: CHILD_BLOG_XML,
        ok: true,
      },
      "https://example.com/sitemap-services.xml": {
        status: 200,
        text: CHILD_SERVICES_XML,
        ok: true,
      },
    });

    // Total across all children is 6 URLs, set ceiling to 3
    const result = await parseSitemap(
      { url: "https://example.com/sitemap.xml", maxUrls: 3 },
      fetcher
    );

    expect(result.urls.length).toBe(3);
    expect(result.errors.filter((e) => e.code === "too_large")).toHaveLength(1);
    expect(result.childSitemapsFound).toBe(3);
    // No children actually failed - ceiling is not a failure
    expect(result.childSitemapsFailed).toBe(0);
  });

  it("discovers sitemap via robots.txt Sitemap: directive", async () => {
    const fetcher = createMockFetcher({
      // All standard locations fail
      "https://example.com/robots.txt": {
        status: 200,
        text: ROBOTS_TXT,
        ok: true,
      },
      "https://example.com/custom-sitemap.xml": {
        status: 200,
        text: URLSET_XML,
        ok: true,
      },
    });

    const result = await parseSitemap({ url: "example.com" }, fetcher);

    expect(result.sitemapUrl).toBe(
      "https://example.com/custom-sitemap.xml"
    );
    expect(result.urls.length).toBeGreaterThan(0);
  });

  it("returns not_found error when no sitemap can be found", async () => {
    const fetcher: SitemapFetcher = async () => ({
      status: 404,
      text: "Not Found",
      ok: false,
    });

    const result = await parseSitemap({ url: "example.com" }, fetcher);

    expect(result.urls).toHaveLength(0);
    expect(result.errors.some((e) => e.code === "not_found")).toBe(true);
  });

  it("reports parseTimeMs", async () => {
    const fetcher = createMockFetcher({
      "https://example.com/sitemap.xml": {
        status: 200,
        text: URLSET_XML,
        ok: true,
      },
    });

    const result = await parseSitemap(
      { url: "https://example.com/sitemap.xml" },
      fetcher
    );
    expect(result.parseTimeMs).toBeGreaterThanOrEqual(0);
  });
});
