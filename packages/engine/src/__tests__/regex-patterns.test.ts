import { describe, it, expect } from "vitest";
import {
  getPatternsForVertical,
  getHomeServicesPatterns,
  getLegalPatterns,
  getSharedPatterns,
} from "../classifier/regex-patterns.js";
import { PageType, Vertical } from "../types/classification.js";

describe("getPatternsForVertical", () => {
  it("returns patterns sorted by priority descending", () => {
    const patterns = getPatternsForVertical(Vertical.HOME_SERVICES);
    for (let i = 1; i < patterns.length; i++) {
      expect(patterns[i - 1].priority).toBeGreaterThanOrEqual(patterns[i].priority);
    }
  });

  it("includes shared patterns for home services", () => {
    const patterns = getPatternsForVertical(Vertical.HOME_SERVICES);
    const names = patterns.map((p) => p.name);
    expect(names).toContain("homepage-root");
    expect(names).toContain("utility-common");
  });

  it("includes shared patterns for legal", () => {
    const patterns = getPatternsForVertical(Vertical.LEGAL);
    const names = patterns.map((p) => p.name);
    expect(names).toContain("homepage-root");
    expect(names).toContain("utility-legal-compliance");
  });

  it("merges both verticals for UNKNOWN", () => {
    const patterns = getPatternsForVertical(Vertical.UNKNOWN);
    const names = patterns.map((p) => p.name);
    expect(names).toContain("hs-service-area-parent");
    expect(names).toContain("legal-practice-area");
    expect(names).toContain("homepage-root");
  });
});

describe("home services patterns", () => {
  const patterns = getPatternsForVertical(Vertical.HOME_SERVICES);

  const testCases: [string, PageType][] = [
    ["/", PageType.HOMEPAGE],
    ["/home", PageType.HOMEPAGE],
    ["/home/", PageType.HOMEPAGE],
    ["/service-areas/phoenix/", PageType.SERVICE_AREA_PARENT],
    ["/service-areas/miami", PageType.SERVICE_AREA_PARENT],
    ["/service-areas/phoenix/pest-control/", PageType.SERVICE_AREA_CHILD],
    ["/service-areas/phoenix/pest-control", PageType.SERVICE_AREA_CHILD],
    ["/services/pest-control/", PageType.SERVICE_LINE],
    ["/services/hvac-repair", PageType.SERVICE_LINE],
    ["/our-services/plumbing/", PageType.SERVICE_LINE],
    ["/locations/downtown/", PageType.LOCATION_PAGE],
    ["/areas-we-serve/tampa/", PageType.SERVICE_AREA_PARENT],
    ["/areas-we-serve/tampa/termite-control/", PageType.SERVICE_AREA_CHILD],
    ["/service-area/dallas/", PageType.SERVICE_AREA_PARENT],
    ["/service-area/dallas/pest-control/", PageType.SERVICE_AREA_CHILD],
    ["/about/", PageType.ABOUT_PAGE],
    ["/contact-us/", PageType.CONTACT_PAGE],
    ["/privacy-policy", PageType.UTILITY],
    ["/terms-of-service/", PageType.UTILITY],
  ];

  for (const [path, expectedType] of testCases) {
    it(`matches "${path}" as ${expectedType}`, () => {
      const match = patterns.find((p) => p.regex.test(path.toLowerCase()));
      expect(match).toBeDefined();
      expect(match!.pageType).toBe(expectedType);
    });
  }

  it("matches blog post URLs as BLOG_POST", () => {
    const match = patterns.find((p) => p.regex.test("/blog/pest-tips/"));
    expect(match).toBeDefined();
    expect(match!.pageType).toBe(PageType.BLOG_POST);
  });

  it("does NOT match flat slug URLs", () => {
    const match = patterns.find((p) => p.regex.test("/phoenix-pest-control/"));
    expect(match).toBeUndefined();
  });
});

describe("legal patterns", () => {
  const patterns = getPatternsForVertical(Vertical.LEGAL);

  const testCases: [string, PageType][] = [
    ["/", PageType.HOMEPAGE],
    ["/practice-areas/personal-injury/", PageType.PRACTICE_AREA],
    ["/attorneys/jane-smith/", PageType.ATTORNEY_PROFILE],
    ["/attorney/maria-garcia/", PageType.ATTORNEY_PROFILE],
    ["/our-team/robert-johnson/", PageType.ATTORNEY_PROFILE],
    ["/team/sarah-williams/", PageType.ATTORNEY_PROFILE],
    ["/lawyers/michael-brown/", PageType.ATTORNEY_PROFILE],
    ["/staff/lisa-davis/", PageType.ATTORNEY_PROFILE],
    ["/locations/downtown-office/", PageType.LOCATION_PAGE],
    ["/offices/downtown-chicago/", PageType.LOCATION_PAGE],
    ["/areas-of-practice/criminal-defense/", PageType.PRACTICE_AREA],
    ["/legal-services/estate-planning/", PageType.PRACTICE_AREA],
    ["/service-areas/phoenix/", PageType.SERVICE_AREA_PARENT],
    ["/about/", PageType.ABOUT_PAGE],
  ];

  for (const [path, expectedType] of testCases) {
    it(`matches "${path}" as ${expectedType}`, () => {
      const match = patterns.find((p) => p.regex.test(path.toLowerCase()));
      expect(match).toBeDefined();
      expect(match!.pageType).toBe(expectedType);
    });
  }
});

describe("priority ordering", () => {
  it("service-area-child has higher priority than service-area-parent in HS", () => {
    const hs = getHomeServicesPatterns();
    const child = hs.find((p) => p.name === "hs-service-area-child")!;
    const parent = hs.find((p) => p.name === "hs-service-area-parent")!;
    expect(child.priority).toBeGreaterThan(parent.priority);
  });

  it("practice-area has higher priority than service-area-parent in legal", () => {
    const legal = getLegalPatterns();
    const pa = legal.find((p) => p.name === "legal-practice-area")!;
    const sa = legal.find((p) => p.name === "legal-service-area-parent")!;
    expect(pa.priority).toBeGreaterThan(sa.priority);
  });

  it("areas-we-serve-child has higher priority than areas-we-serve-parent", () => {
    const hs = getHomeServicesPatterns();
    const child = hs.find((p) => p.name === "hs-areas-we-serve-child")!;
    const parent = hs.find((p) => p.name === "hs-areas-we-serve-parent")!;
    expect(child.priority).toBeGreaterThan(parent.priority);
  });

  it("service-area-singular-child has higher priority than singular-parent", () => {
    const hs = getHomeServicesPatterns();
    const child = hs.find((p) => p.name === "hs-service-area-singular-child")!;
    const parent = hs.find((p) => p.name === "hs-service-area-singular-parent")!;
    expect(child.priority).toBeGreaterThan(parent.priority);
  });
});

describe("getSharedPatterns", () => {
  it("returns homepage and utility patterns", () => {
    const shared = getSharedPatterns();
    const types = shared.map((p) => p.pageType);
    expect(types).toContain(PageType.HOMEPAGE);
    expect(types).toContain(PageType.UTILITY);
  });
});
