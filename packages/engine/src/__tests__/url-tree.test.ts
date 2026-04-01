import { describe, it, expect } from "vitest";
import { buildUrlTree, isHubPage } from "../classifier/url-tree.js";
import { PageType, ClassificationMethod, type ClassifiedURL } from "../types/classification.js";

function makeClassified(url: string, pageType: PageType): ClassifiedURL {
  return {
    url,
    pageType,
    confidence: 0.90,
    method: ClassificationMethod.REGEX,
  };
}

describe("isHubPage", () => {
  it("detects /service-areas/ as a hub page", () => {
    expect(isHubPage("https://example.com/service-areas/")).toBe(true);
    expect(isHubPage("https://example.com/service-areas")).toBe(true);
  });

  it("detects /locations/ as a hub page", () => {
    expect(isHubPage("https://example.com/locations/")).toBe(true);
  });

  it("detects /attorneys/ as a hub page", () => {
    expect(isHubPage("https://example.com/attorneys/")).toBe(true);
  });

  it("detects /services/ as a hub page", () => {
    expect(isHubPage("https://example.com/services/")).toBe(true);
  });

  it("does NOT detect /service-areas/phoenix/ as a hub page", () => {
    expect(isHubPage("https://example.com/service-areas/phoenix/")).toBe(false);
  });

  it("does NOT detect root / as a hub page", () => {
    expect(isHubPage("https://example.com/")).toBe(false);
  });

  it("does NOT detect random pages as hub pages", () => {
    expect(isHubPage("https://example.com/pest-control/")).toBe(false);
  });
});

describe("buildUrlTree - parent-wins", () => {
  it("sets inheritsFrom on SERVICE_AREA_CHILD pointing to its parent", () => {
    const classifications = [
      makeClassified("https://example.com/service-areas/phoenix", PageType.SERVICE_AREA_PARENT),
      makeClassified("https://example.com/service-areas/phoenix/pest-control", PageType.SERVICE_AREA_CHILD),
      makeClassified("https://example.com/service-areas/phoenix/termite-treatment", PageType.SERVICE_AREA_CHILD),
    ];

    buildUrlTree(classifications);

    const child1 = classifications[1];
    const child2 = classifications[2];
    expect(child1.inheritsFrom).toBe("https://example.com/service-areas/phoenix");
    expect(child2.inheritsFrom).toBe("https://example.com/service-areas/phoenix");
  });

  it("does NOT set inheritsFrom when parent is a hub page", () => {
    const classifications = [
      makeClassified("https://example.com/service-areas", PageType.SERVICE_AREA_PARENT),
      makeClassified("https://example.com/service-areas/phoenix", PageType.SERVICE_AREA_PARENT),
      makeClassified("https://example.com/service-areas/phoenix/pest-control", PageType.SERVICE_AREA_CHILD),
    ];

    buildUrlTree(classifications);

    // /service-areas is a hub, so /service-areas/phoenix is the effective parent
    const child = classifications[2];
    expect(child.inheritsFrom).toBe("https://example.com/service-areas/phoenix");

    // /service-areas/phoenix should NOT inherit from the hub
    const phoenix = classifications[1];
    expect(phoenix.inheritsFrom).toBeUndefined();
  });

  it("does NOT set inheritsFrom on SERVICE_LINE pages", () => {
    const classifications = [
      makeClassified("https://example.com/services/pest-control", PageType.SERVICE_LINE),
      makeClassified("https://example.com/service-areas/phoenix", PageType.SERVICE_AREA_PARENT),
    ];

    buildUrlTree(classifications);

    expect(classifications[0].inheritsFrom).toBeUndefined();
  });

  it("handles multiple parents with respective children", () => {
    const classifications = [
      makeClassified("https://example.com/service-areas/phoenix", PageType.SERVICE_AREA_PARENT),
      makeClassified("https://example.com/service-areas/miami", PageType.SERVICE_AREA_PARENT),
      makeClassified("https://example.com/service-areas/phoenix/pest-control", PageType.SERVICE_AREA_CHILD),
      makeClassified("https://example.com/service-areas/miami/rodent-control", PageType.SERVICE_AREA_CHILD),
    ];

    buildUrlTree(classifications);

    expect(classifications[2].inheritsFrom).toBe("https://example.com/service-areas/phoenix");
    expect(classifications[3].inheritsFrom).toBe("https://example.com/service-areas/miami");
  });

  it("siblings do not inherit from each other", () => {
    const classifications = [
      makeClassified("https://example.com/service-areas/phoenix", PageType.SERVICE_AREA_PARENT),
      makeClassified("https://example.com/service-areas/miami", PageType.SERVICE_AREA_PARENT),
    ];

    buildUrlTree(classifications);

    expect(classifications[0].inheritsFrom).toBeUndefined();
    expect(classifications[1].inheritsFrom).toBeUndefined();
  });

  it("homepage does not get inheritsFrom", () => {
    const classifications = [
      makeClassified("https://example.com/", PageType.HOMEPAGE),
      makeClassified("https://example.com/service-areas/phoenix", PageType.SERVICE_AREA_PARENT),
    ];

    buildUrlTree(classifications);

    expect(classifications[0].inheritsFrom).toBeUndefined();
  });

  it("child with no matching parent keeps inheritsFrom undefined", () => {
    const classifications = [
      makeClassified("https://example.com/service-areas/phoenix/pest-control", PageType.SERVICE_AREA_CHILD),
    ];

    buildUrlTree(classifications);

    expect(classifications[0].inheritsFrom).toBeUndefined();
  });
});
