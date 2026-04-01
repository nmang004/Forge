import { describe, it, expect } from "vitest";
import { classifyAllUrls } from "../classifier/index.js";
import { PageType, Vertical } from "../types/classification.js";

describe("classifyAllUrls - home services integration", () => {
  const urls = [
    "https://example.com/",
    "https://example.com/service-areas/phoenix",
    "https://example.com/service-areas/miami",
    "https://example.com/service-areas/dallas",
    "https://example.com/service-areas/denver",
    "https://example.com/service-areas/atlanta",
    "https://example.com/service-areas/phoenix/pest-control",
    "https://example.com/service-areas/phoenix/termite-treatment",
    "https://example.com/service-areas/miami/pest-control",
    "https://example.com/service-areas/miami/rodent-control",
    "https://example.com/service-areas/dallas/pest-control",
    "https://example.com/services/pest-control",
    "https://example.com/services/termite-treatment",
    "https://example.com/services/rodent-control",
    "https://example.com/services/bed-bug-removal",
    "https://example.com/services/mosquito-control",
    "https://example.com/locations/downtown",
    "https://example.com/about",
    "https://example.com/contact",
    "https://example.com/faq",
    // Unclassifiable
    "https://example.com/get-a-quote",
    "https://example.com/residential",
    "https://example.com/commercial",
  ];

  const result = classifyAllUrls({
    vertical: Vertical.HOME_SERVICES,
    urls,
  });

  it("classifies all URLs", () => {
    expect(result.classifications).toHaveLength(urls.length);
  });

  it("correctly classifies homepage", () => {
    const homepage = result.classifications.find((c) => c.url === "https://example.com/");
    expect(homepage?.pageType).toBe(PageType.HOMEPAGE);
  });

  it("correctly classifies service area parents", () => {
    const parents = result.classifications.filter(
      (c) => c.pageType === PageType.SERVICE_AREA_PARENT
    );
    expect(parents).toHaveLength(5);
  });

  it("correctly classifies service area children", () => {
    const children = result.classifications.filter(
      (c) => c.pageType === PageType.SERVICE_AREA_CHILD
    );
    expect(children).toHaveLength(5);
  });

  it("correctly classifies service lines", () => {
    const services = result.classifications.filter(
      (c) => c.pageType === PageType.SERVICE_LINE
    );
    expect(services).toHaveLength(5);
  });

  it("correctly classifies utility pages", () => {
    const utility = result.classifications.filter(
      (c) => c.pageType === PageType.UTILITY
    );
    // faq (about and contact now classified as ABOUT_PAGE and CONTACT_PAGE)
    expect(utility.length).toBeGreaterThanOrEqual(1);
  });

  it("sets inheritsFrom on children pointing to correct parents", () => {
    const phoenixChild = result.classifications.find(
      (c) => c.url === "https://example.com/service-areas/phoenix/pest-control"
    );
    expect(phoenixChild?.inheritsFrom).toBe("https://example.com/service-areas/phoenix");

    const miamiChild = result.classifications.find(
      (c) => c.url === "https://example.com/service-areas/miami/rodent-control"
    );
    expect(miamiChild?.inheritsFrom).toBe("https://example.com/service-areas/miami");
  });

  it("does NOT set inheritsFrom on service lines", () => {
    const services = result.classifications.filter(
      (c) => c.pageType === PageType.SERVICE_LINE
    );
    for (const s of services) {
      expect(s.inheritsFrom).toBeUndefined();
    }
  });

  it("summary total equals input URL count", () => {
    expect(result.summary.total).toBe(urls.length);
  });

  it("summary byType counts add up to total", () => {
    const typeTotal = Object.values(result.summary.byType).reduce((a, b) => a + b, 0);
    expect(typeTotal).toBe(result.summary.total);
  });

  it("summary confidence buckets add up to total", () => {
    const bucketTotal =
      result.summary.highConfidence +
      result.summary.mediumConfidence +
      result.summary.lowConfidence +
      result.summary.unclassified;
    expect(bucketTotal).toBe(result.summary.total);
  });

  it("reports unclassified count correctly", () => {
    const unclassifiedUrls = result.classifications.filter(
      (c) => c.pageType === PageType.UNCLASSIFIED
    );
    expect(result.summary.unclassified).toBe(unclassifiedUrls.length);
  });
});

describe("classifyAllUrls - legal integration", () => {
  const urls = [
    "https://lawfirm.com/",
    "https://lawfirm.com/practice-areas/personal-injury",
    "https://lawfirm.com/practice-areas/car-accidents",
    "https://lawfirm.com/practice-areas/medical-malpractice",
    "https://lawfirm.com/practice-areas/workers-compensation",
    "https://lawfirm.com/attorneys/jane-smith",
    "https://lawfirm.com/attorneys/john-doe",
    "https://lawfirm.com/attorneys/maria-garcia",
    "https://lawfirm.com/our-team/robert-johnson",
    "https://lawfirm.com/locations/downtown-office",
    "https://lawfirm.com/locations/westside-office",
    "https://lawfirm.com/locations/north-campus",
    "https://lawfirm.com/about",
    "https://lawfirm.com/contact",
    "https://lawfirm.com/privacy-policy",
    // Unclassifiable
    "https://lawfirm.com/our-results",
    "https://lawfirm.com/case-studies",
  ];

  const result = classifyAllUrls({
    vertical: Vertical.LEGAL,
    urls,
  });

  it("classifies all URLs", () => {
    expect(result.classifications).toHaveLength(urls.length);
  });

  it("correctly classifies practice areas", () => {
    const practiceAreas = result.classifications.filter(
      (c) => c.pageType === PageType.PRACTICE_AREA
    );
    expect(practiceAreas).toHaveLength(4);
  });

  it("correctly classifies attorney profiles", () => {
    const attorneys = result.classifications.filter(
      (c) => c.pageType === PageType.ATTORNEY_PROFILE
    );
    expect(attorneys).toHaveLength(4);
  });

  it("correctly classifies locations", () => {
    const locations = result.classifications.filter(
      (c) => c.pageType === PageType.LOCATION_PAGE
    );
    expect(locations).toHaveLength(3);
  });

  it("vertical is preserved in result", () => {
    expect(result.vertical).toBe(Vertical.LEGAL);
  });
});

describe("classifyAllUrls - edge cases", () => {
  it("handles empty URL list", () => {
    const result = classifyAllUrls({
      vertical: Vertical.HOME_SERVICES,
      urls: [],
    });
    expect(result.classifications).toHaveLength(0);
    expect(result.summary.total).toBe(0);
  });

  it("truly ambiguous URLs remain UNCLASSIFIED", () => {
    const result = classifyAllUrls({
      vertical: Vertical.HOME_SERVICES,
      urls: [
        "https://example.com/xyz123",
        "https://example.com/page-alpha",
        "https://example.com/section-bravo",
      ],
    });
    expect(result.summary.unclassified).toBe(3);
    expect(result.summary.highConfidence).toBe(0);
  });
});
