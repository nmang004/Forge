import { describe, it, expect } from "vitest";
import { classifyUrl, classifyUrls } from "../classifier/pattern-matcher.js";
import { PageType, ClassificationMethod, Vertical } from "../types/classification.js";

describe("classifyUrl - home services", () => {
  const opts = { vertical: Vertical.HOME_SERVICES };

  it('classifies "/" as HOMEPAGE with 0.95', () => {
    const result = classifyUrl("https://example.com/", opts);
    expect(result.pageType).toBe(PageType.HOMEPAGE);
    expect(result.confidence).toBe(0.95);
  });

  it("classifies /service-areas/phoenix/ as SERVICE_AREA_PARENT", () => {
    const result = classifyUrl("https://example.com/service-areas/phoenix/", opts);
    expect(result.pageType).toBe(PageType.SERVICE_AREA_PARENT);
    expect(result.confidence).toBe(0.90);
  });

  it("classifies /service-areas/phoenix/pest-control/ as SERVICE_AREA_CHILD", () => {
    const result = classifyUrl("https://example.com/service-areas/phoenix/pest-control/", opts);
    expect(result.pageType).toBe(PageType.SERVICE_AREA_CHILD);
    expect(result.confidence).toBe(0.90);
  });

  it("classifies /services/pest-control/ as SERVICE_LINE", () => {
    const result = classifyUrl("https://example.com/services/pest-control/", opts);
    expect(result.pageType).toBe(PageType.SERVICE_LINE);
    expect(result.confidence).toBe(0.85);
  });

  it("classifies /about/ as ABOUT_PAGE", () => {
    const result = classifyUrl("https://example.com/about/", opts);
    expect(result.pageType).toBe(PageType.ABOUT_PAGE);
    expect(result.confidence).toBe(0.85);
  });

  it("classifies unknown URLs as UNCLASSIFIED with confidence 0", () => {
    const result = classifyUrl("https://example.com/some-random-page/", opts);
    expect(result.pageType).toBe(PageType.UNCLASSIFIED);
    expect(result.confidence).toBe(0);
  });

  it("classifies /our-services/plumbing/ as SERVICE_LINE", () => {
    const result = classifyUrl("https://example.com/our-services/plumbing/", opts);
    expect(result.pageType).toBe(PageType.SERVICE_LINE);
    expect(result.confidence).toBe(0.80);
  });

  it("classifies /areas-we-serve/tampa/ as SERVICE_AREA_PARENT", () => {
    const result = classifyUrl("https://example.com/areas-we-serve/tampa/", opts);
    expect(result.pageType).toBe(PageType.SERVICE_AREA_PARENT);
    expect(result.confidence).toBe(0.80);
  });
});

describe("classifyUrl - legal", () => {
  const opts = { vertical: Vertical.LEGAL };

  it("classifies / as HOMEPAGE", () => {
    const result = classifyUrl("https://lawfirm.com/", opts);
    expect(result.pageType).toBe(PageType.HOMEPAGE);
  });

  it("classifies /practice-areas/personal-injury/ as PRACTICE_AREA", () => {
    const result = classifyUrl("https://lawfirm.com/practice-areas/personal-injury/", opts);
    expect(result.pageType).toBe(PageType.PRACTICE_AREA);
    expect(result.confidence).toBe(0.90);
  });

  it("classifies /attorneys/jane-smith/ as ATTORNEY_PROFILE", () => {
    const result = classifyUrl("https://lawfirm.com/attorneys/jane-smith/", opts);
    expect(result.pageType).toBe(PageType.ATTORNEY_PROFILE);
    expect(result.confidence).toBe(0.90);
  });

  it("classifies /our-team/robert-johnson/ as ATTORNEY_PROFILE", () => {
    const result = classifyUrl("https://lawfirm.com/our-team/robert-johnson/", opts);
    expect(result.pageType).toBe(PageType.ATTORNEY_PROFILE);
    expect(result.confidence).toBe(0.85);
  });

  it("classifies /locations/downtown/ as LOCATION_PAGE", () => {
    const result = classifyUrl("https://lawfirm.com/locations/downtown/", opts);
    expect(result.pageType).toBe(PageType.LOCATION_PAGE);
  });

  it("classifies /offices/downtown-chicago/ as LOCATION_PAGE", () => {
    const result = classifyUrl("https://lawfirm.com/offices/downtown-chicago/", opts);
    expect(result.pageType).toBe(PageType.LOCATION_PAGE);
  });
});

describe("classifyUrl - general behavior", () => {
  it("always sets method to REGEX", () => {
    const result = classifyUrl("https://example.com/services/pest-control/", {
      vertical: Vertical.HOME_SERVICES,
    });
    expect(result.method).toBe(ClassificationMethod.REGEX);
  });

  it("preserves the original URL in the result", () => {
    const url = "https://example.com/Services/Pest-Control/";
    const result = classifyUrl(url, { vertical: Vertical.HOME_SERVICES });
    expect(result.url).toBe(url);
  });

  it("matches case-insensitively", () => {
    const result = classifyUrl("https://example.com/SERVICE-AREAS/PHOENIX/", {
      vertical: Vertical.HOME_SERVICES,
    });
    expect(result.pageType).toBe(PageType.SERVICE_AREA_PARENT);
  });

  it("matches URLs with and without trailing slashes", () => {
    const withSlash = classifyUrl("https://example.com/services/pest-control/", {
      vertical: Vertical.HOME_SERVICES,
    });
    const withoutSlash = classifyUrl("https://example.com/services/pest-control", {
      vertical: Vertical.HOME_SERVICES,
    });
    expect(withSlash.pageType).toBe(withoutSlash.pageType);
  });

  it("stores pageTitle when provided", () => {
    const result = classifyUrl("https://example.com/services/pest-control/", {
      vertical: Vertical.HOME_SERVICES,
      pageTitle: "Pest Control Services",
    });
    expect(result.pageTitle).toBe("Pest Control Services");
  });

  it("boosts confidence when title contains service keywords", () => {
    const base = classifyUrl("https://example.com/services/pest-control/", {
      vertical: Vertical.HOME_SERVICES,
    });
    const boosted = classifyUrl("https://example.com/services/pest-control/", {
      vertical: Vertical.HOME_SERVICES,
      pageTitle: "Professional Pest Control Services",
    });
    expect(boosted.confidence).toBeGreaterThan(base.confidence);
  });

  it("caps boosted confidence at 1.0", () => {
    const result = classifyUrl("https://example.com/services/pest-control/", {
      vertical: Vertical.HOME_SERVICES,
      pageTitle: "Pest Control Services Near You",
    });
    expect(result.confidence).toBeLessThanOrEqual(1.0);
  });
});

describe("classifyUrls (batch)", () => {
  it("classifies a batch and preserves order", () => {
    const urls = [
      "https://example.com/",
      "https://example.com/services/pest-control/",
      "https://example.com/about/",
      "https://example.com/random-page/",
    ];
    const results = classifyUrls(urls, { vertical: Vertical.HOME_SERVICES });

    expect(results).toHaveLength(4);
    expect(results[0].pageType).toBe(PageType.HOMEPAGE);
    expect(results[1].pageType).toBe(PageType.SERVICE_LINE);
    expect(results[2].pageType).toBe(PageType.ABOUT_PAGE);
    expect(results[3].pageType).toBe(PageType.UNCLASSIFIED);
  });
});
