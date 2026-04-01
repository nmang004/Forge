import { describe, it, expect } from "vitest";
import {
  normalizeUrl,
  extractPath,
  parseCityFromSlug,
  isChildUrl,
  extractDomain,
  parseSlug,
} from "../utils/url-utils.js";

describe("normalizeUrl", () => {
  it("removes trailing slashes (non-root)", () => {
    expect(normalizeUrl("https://example.com/services/")).toBe(
      "https://example.com/services"
    );
  });

  it("preserves root trailing slash", () => {
    expect(normalizeUrl("https://example.com/")).toBe("https://example.com/");
  });

  it("lowercases hostname", () => {
    expect(normalizeUrl("https://EXAMPLE.COM/Page")).toBe(
      "https://example.com/Page"
    );
  });

  it("removes URL fragments", () => {
    expect(normalizeUrl("https://example.com/page#section")).toBe(
      "https://example.com/page"
    );
  });

  it("removes utm tracking parameters", () => {
    expect(
      normalizeUrl("https://example.com/page?utm_source=google&utm_medium=cpc")
    ).toBe("https://example.com/page");
  });

  it("removes fbclid and gclid", () => {
    expect(
      normalizeUrl("https://example.com/page?fbclid=abc123&gclid=xyz456")
    ).toBe("https://example.com/page");
  });

  it("preserves non-tracking query parameters", () => {
    const result = normalizeUrl(
      "https://example.com/page?id=42&utm_source=google"
    );
    expect(result).toBe("https://example.com/page?id=42");
  });

  it("adds https:// to bare domains", () => {
    expect(normalizeUrl("example.com/page")).toBe(
      "https://example.com/page"
    );
  });

  it("converts http to https", () => {
    expect(normalizeUrl("http://example.com/page")).toBe(
      "https://example.com/page"
    );
  });

  it("handles URLs with ports", () => {
    const result = normalizeUrl("https://example.com:8080/page");
    expect(result).toContain("example.com");
    expect(result).toContain("/page");
  });

  it("deduplicates identical URLs after normalization", () => {
    const a = normalizeUrl("https://EXAMPLE.COM/services/");
    const b = normalizeUrl("https://example.com/services");
    expect(a).toBe(b);
  });
});

describe("extractPath", () => {
  it("returns clean path without query string", () => {
    expect(extractPath("https://example.com/services?page=1")).toBe(
      "/services"
    );
  });

  it("returns clean path without fragment", () => {
    expect(extractPath("https://example.com/about#team")).toBe("/about");
  });

  it('returns "/" for root URLs', () => {
    expect(extractPath("https://example.com/")).toBe("/");
    expect(extractPath("https://example.com")).toBe("/");
  });

  it("removes trailing slash from non-root paths", () => {
    expect(extractPath("https://example.com/services/")).toBe("/services");
  });

  it("handles bare domain input", () => {
    expect(extractPath("example.com/page")).toBe("/page");
  });
});

describe("parseCityFromSlug", () => {
  it("parses single-word city", () => {
    expect(parseCityFromSlug("phoenix")).toBe("Phoenix");
  });

  it("parses hyphenated city names", () => {
    expect(parseCityFromSlug("new-york-city")).toBe("New York City");
  });

  it("handles state abbreviations in slug", () => {
    expect(parseCityFromSlug("fort-worth-tx")).toBe("Fort Worth Tx");
  });

  it("handles path with leading/trailing slashes", () => {
    expect(parseCityFromSlug("/phoenix/")).toBe("Phoenix");
  });

  it("takes last segment from multi-segment path", () => {
    expect(parseCityFromSlug("/service-areas/phoenix")).toBe("Phoenix");
  });
});

describe("isChildUrl", () => {
  it("identifies direct parent-child relationship", () => {
    expect(
      isChildUrl(
        "https://example.com/service-areas/phoenix",
        "https://example.com/service-areas/phoenix/pest-control"
      )
    ).toBe(true);
  });

  it("root is parent of everything", () => {
    expect(
      isChildUrl("https://example.com/", "https://example.com/services")
    ).toBe(true);
  });

  it("returns false for same URL", () => {
    expect(
      isChildUrl(
        "https://example.com/services",
        "https://example.com/services"
      )
    ).toBe(false);
  });

  it("returns false for siblings", () => {
    expect(
      isChildUrl(
        "https://example.com/services",
        "https://example.com/locations"
      )
    ).toBe(false);
  });

  it("returns false when child does not share parent path prefix", () => {
    expect(
      isChildUrl(
        "https://example.com/service-areas/phoenix",
        "https://example.com/service-areas/miami"
      )
    ).toBe(false);
  });

  it("returns false for cross-domain URLs", () => {
    expect(
      isChildUrl(
        "https://example.com/services",
        "https://attacker.com/services/evil"
      )
    ).toBe(false);
  });

  it("handles nested children (grandchild)", () => {
    expect(
      isChildUrl(
        "https://example.com/service-areas",
        "https://example.com/service-areas/phoenix/pest-control"
      )
    ).toBe(true);
  });
});

describe("extractDomain", () => {
  it("extracts domain from full URL", () => {
    expect(extractDomain("https://www.example.com/page")).toBe("example.com");
  });

  it("handles bare domain", () => {
    expect(extractDomain("example.com")).toBe("example.com");
  });

  it("strips www prefix", () => {
    expect(extractDomain("www.example.com")).toBe("example.com");
  });

  it("handles http:// prefix", () => {
    expect(extractDomain("http://example.com")).toBe("example.com");
  });

  it("handles domain with port", () => {
    expect(extractDomain("https://example.com:8080/page")).toBe("example.com");
  });

  it("handles subdomains beyond www", () => {
    expect(extractDomain("https://blog.example.com")).toBe("blog.example.com");
  });
});

describe("parseSlug", () => {
  it("returns last path segment", () => {
    expect(parseSlug("https://example.com/services/pest-control")).toBe(
      "pest-control"
    );
  });

  it("returns empty string for root URL", () => {
    expect(parseSlug("https://example.com/")).toBe("");
  });
});
