import { describe, it, expect } from "vitest";
import {
  filterExcludedUrls,
  DEFAULT_EXCLUSION_PATTERNS,
} from "../classifier/exclusion-filter.js";

describe("filterExcludedUrls", () => {
  const serviceUrls = [
    "https://example.com/",
    "https://example.com/services/pest-control",
    "https://example.com/service-areas/phoenix",
    "https://example.com/service-areas/phoenix/pest-control",
    "https://example.com/locations/downtown",
  ];

  const blogUrls = [
    "https://example.com/blog/how-to-prevent-termites",
    "https://example.com/blog/pest-control-tips",
    "https://example.com/blog/category/guides",
  ];

  const utilityUrls = [
    "https://example.com/privacy-policy",
    "https://example.com/terms-of-service",
    "https://example.com/sitemap.xml",
  ];

  it("does NOT filter blog post URLs (blog is now classified, not excluded)", () => {
    const blogPostUrls = [
      "https://example.com/blog/how-to-prevent-termites",
      "https://example.com/blog/pest-control-tips",
    ];
    const result = filterExcludedUrls(blogPostUrls);
    expect(result.totalExcluded).toBe(0);
    expect(result.actionableUrls).toHaveLength(blogPostUrls.length);
  });

  it("does NOT filter service area or service line URLs", () => {
    const result = filterExcludedUrls(serviceUrls);
    expect(result.actionableUrls).toEqual(serviceUrls);
    expect(result.totalExcluded).toBe(0);
  });

  it("filters utility pages (privacy-policy, terms-of-service)", () => {
    const result = filterExcludedUrls(utilityUrls);
    expect(result.totalExcluded).toBe(3);
  });

  it("custom patterns are additive with defaults", () => {
    const urls = [
      "https://example.com/services/pest-control",
      "https://example.com/blog/post",
      "https://example.com/careers/apply",
    ];
    const result = filterExcludedUrls(urls, {
      patterns: ["/careers/"],
    });
    // blog is no longer excluded by default, careers excluded by custom
    expect(result.totalExcluded).toBe(1);
    expect(result.actionableUrls).toEqual([
      "https://example.com/services/pest-control",
      "https://example.com/blog/post",
    ]);
  });

  it("useDefaults: false only uses custom patterns", () => {
    const urls = [
      "https://example.com/blog/post",
      "https://example.com/careers/apply",
    ];
    const result = filterExcludedUrls(urls, {
      patterns: ["/careers/"],
      useDefaults: false,
    });
    // Only /careers/ pattern is active, blog should pass through
    expect(result.actionableUrls).toEqual([
      "https://example.com/blog/post",
    ]);
    expect(result.totalExcluded).toBe(1);
  });

  it("matching is case-insensitive", () => {
    const result = filterExcludedUrls([
      "https://example.com/NEWS/update",
    ]);
    expect(result.totalExcluded).toBe(1);
  });

  it("tracks excludedByPattern counts correctly", () => {
    const urls = [
      "https://example.com/resources/guide-1",
      "https://example.com/resources/guide-2",
      "https://example.com/news/update",
      "https://example.com/services/plumbing",
    ];
    const result = filterExcludedUrls(urls);
    // 2 resource URLs + 1 news URL
    expect(result.excludedByPattern["/resources/"]).toBe(2);
    expect(result.excludedByPattern["/news/"]).toBe(1);
    expect(result.totalExcluded).toBe(3);
    expect(result.totalActionable).toBe(1);
  });

  it("/resources/ does not match /plumbing-resources-guide/ as substring", () => {
    // /resources/ as a pattern requires the exact "/resources/" substring.
    const result = filterExcludedUrls([
      "https://example.com/plumbing-resources-guide",
    ]);
    // "/plumbing-resources-guide" does NOT contain "/resources/" as substring
    expect(result.totalExcluded).toBe(0);
  });

  it("blog URLs are no longer excluded by default patterns", () => {
    const result = filterExcludedUrls([
      "https://example.com/blog",
      "https://example.com/blog/my-post",
    ]);
    // blog patterns removed — blog URLs pass through for classification
    expect(result.totalExcluded).toBe(0);
  });

  it("returns empty output for empty input", () => {
    const result = filterExcludedUrls([]);
    expect(result.actionableUrls).toEqual([]);
    expect(result.excludedUrls).toEqual([]);
    expect(result.totalInput).toBe(0);
  });

  it("no patterns means no filtering", () => {
    const urls = [
      "https://example.com/blog/post",
      "https://example.com/services/plumbing",
    ];
    const result = filterExcludedUrls(urls, {
      useDefaults: false,
      patterns: [],
    });
    expect(result.actionableUrls).toEqual(urls);
    expect(result.totalExcluded).toBe(0);
  });

  it("DEFAULT_EXCLUSION_PATTERNS includes all arch spec patterns", () => {
    expect(DEFAULT_EXCLUSION_PATTERNS).not.toContain("/blog/");
    expect(DEFAULT_EXCLUSION_PATTERNS).not.toContain("/blog");
    expect(DEFAULT_EXCLUSION_PATTERNS).toContain("/resources/");
    expect(DEFAULT_EXCLUSION_PATTERNS).toContain("/news/");
    expect(DEFAULT_EXCLUSION_PATTERNS).toContain("/tag/");
    expect(DEFAULT_EXCLUSION_PATTERNS).toContain("/category/");
    expect(DEFAULT_EXCLUSION_PATTERNS).toContain("/author/");
    expect(DEFAULT_EXCLUSION_PATTERNS).toContain("/page/");
    expect(DEFAULT_EXCLUSION_PATTERNS).toContain("/search/");
    expect(DEFAULT_EXCLUSION_PATTERNS).toContain("/privacy-policy");
    expect(DEFAULT_EXCLUSION_PATTERNS).toContain("/wp-content/");
    expect(DEFAULT_EXCLUSION_PATTERNS).toContain("/wp-admin/");
    expect(DEFAULT_EXCLUSION_PATTERNS).toContain("/feed/");
  });
});
