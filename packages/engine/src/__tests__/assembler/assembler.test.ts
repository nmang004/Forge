import { describe, it, expect } from "vitest";
import { assembleAllPages } from "../../assembler/index.js";
import { PageType, ClassificationMethod, Vertical, type ClassifiedURL } from "../../types/classification.js";
import { ExtractionSource, type ExtractionResult, type ExtractedField, type ExtractedFields } from "../../types/extraction.js";

function makeField(value: string | null, confidence = 0.9): ExtractedField {
  return { value, confidence, source: ExtractionSource.SEMANTIC_HTML };
}

function emptyField(): ExtractedField {
  return { value: null, confidence: 0, source: ExtractionSource.TEXT_PATTERN };
}

function makeFields(overrides: Partial<Record<keyof ExtractedFields, ExtractedField>> = {}): ExtractedFields {
  return {
    businessName: emptyField(),
    streetAddress: emptyField(),
    city: emptyField(),
    state: emptyField(),
    zip: emptyField(),
    phone: emptyField(),
    hours: emptyField(),
    serviceDescription: emptyField(),
    serviceName: emptyField(),
    attorneyName: emptyField(),
    attorneyTitle: emptyField(),
    attorneyImageUrl: emptyField(),
    breadcrumbs: emptyField(),
    socialLinks: emptyField(),
    // Enrichment fields
    logoUrl: emptyField(),
    imageUrl: emptyField(),
    geoLatitude: emptyField(),
    geoLongitude: emptyField(),
    hasMapUrl: emptyField(),
    datePublished: emptyField(),
    dateModified: emptyField(),
    // Blog-specific
    articleBody: emptyField(),
    articleAuthor: emptyField(),
    articleTitle: emptyField(),
    // Video-specific
    videoName: emptyField(),
    videoThumbnail: emptyField(),
    videoContentUrl: emptyField(),
    videoUploadDate: emptyField(),
    ...overrides,
  };
}

function makeClassified(url: string, pageType: PageType, inheritsFrom?: string): ClassifiedURL {
  return { url, pageType, confidence: 0.9, method: ClassificationMethod.REGEX, inheritsFrom };
}

function makeExtraction(url: string, fields: ExtractedFields): ExtractionResult {
  return { url, success: true, fields, existingSchema: [], extractedAt: new Date().toISOString() };
}

describe("assembleAllPages - home services", () => {
  const homepage = makeClassified("https://example.com/", PageType.HOMEPAGE);
  const serviceArea = makeClassified("https://example.com/service-areas/phoenix", PageType.SERVICE_AREA_PARENT);
  const serviceChild = makeClassified("https://example.com/service-areas/phoenix/pest-control", PageType.SERVICE_AREA_CHILD, "https://example.com/service-areas/phoenix");
  const serviceLine = makeClassified("https://example.com/services/pest-control", PageType.SERVICE_LINE);
  const utility = makeClassified("https://example.com/about", PageType.UTILITY);

  const homepageFields = makeFields({
    businessName: makeField("Acme Pest Control"),
    phone: makeField("(555) 123-4567"),
    streetAddress: makeField("123 Main St"),
    city: makeField("Phoenix"),
    state: makeField("AZ"),
  });

  const serviceAreaFields = makeFields({
    businessName: makeField("Acme Pest Control"),
    phone: makeField("(555) 123-4567"),
    city: makeField("Phoenix"),
    state: makeField("AZ"),
  });

  const serviceLineFields = makeFields({
    serviceName: makeField("Pest Control"),
    serviceDescription: makeField("Professional pest control services for your home and business."),
  });

  const result = assembleAllPages({
    classifications: [homepage, serviceArea, serviceChild, serviceLine, utility],
    extractions: [
      makeExtraction("https://example.com/", homepageFields),
      makeExtraction("https://example.com/service-areas/phoenix", serviceAreaFields),
      makeExtraction("https://example.com/service-areas/phoenix/pest-control", makeFields()),
      makeExtraction("https://example.com/services/pest-control", serviceLineFields),
      makeExtraction("https://example.com/about", makeFields()),
    ],
    vertical: Vertical.HOME_SERVICES,
    siteUrl: "https://example.com",
  });

  it("assembles all pages", () => {
    expect(result).toHaveLength(5);
  });

  it("generates Organization + LocalBusiness for homepage", () => {
    const hp = result.find((r) => r.url === "https://example.com/");
    expect(hp!.schemas.length).toBeGreaterThanOrEqual(1);
    const types = hp!.schemas.map((s) => s.schemaType);
    expect(types).toContain("Organization");
  });

  it("generates LocalBusiness for service area parent", () => {
    const sa = result.find((r) => r.url === "https://example.com/service-areas/phoenix");
    const types = sa!.schemas.map((s) => s.schemaType);
    expect(types.some((t) => t !== "BreadcrumbList")).toBe(true);
  });

  it("generates only BreadcrumbList + WebPage for service area child (parent-wins)", () => {
    const child = result.find((r) => r.url === "https://example.com/service-areas/phoenix/pest-control");
    const types = child!.schemas.map((s) => s.schemaType);
    expect(types).not.toContain("PestControlService");
    expect(types).toContain("WebPage");
  });

  it("generates Service for service line", () => {
    const sl = result.find((r) => r.url === "https://example.com/services/pest-control");
    const types = sl!.schemas.map((s) => s.schemaType);
    expect(types).toContain("Service");
  });

  it("generates no schema for utility pages", () => {
    const u = result.find((r) => r.url === "https://example.com/about");
    expect(u!.schemas).toHaveLength(0);
  });

  it("detects subtype from homepage business name", () => {
    const hp = result.find((r) => r.url === "https://example.com/");
    const lb = hp!.schemas.find((s) => s.schemaType !== "Organization");
    expect(lb?.schemaType).toBe("PestControlService");
  });

  it("uses provider name from homepage in Service schema", () => {
    const sl = result.find((r) => r.url === "https://example.com/services/pest-control");
    const svc = sl!.schemas.find((s) => s.schemaType === "Service");
    expect((svc?.jsonLd as Record<string, unknown>)?.provider).toBeDefined();
  });
});

describe("assembleAllPages - edge cases", () => {
  it("handles failed extraction gracefully", () => {
    const result = assembleAllPages({
      classifications: [
        makeClassified("https://example.com/services/plumbing", PageType.SERVICE_LINE),
      ],
      extractions: [
        {
          url: "https://example.com/services/plumbing",
          success: false,
          errorCode: "timeout" as never,
          errorMessage: "Fetch timed out",
          fields: makeFields(),
          existingSchema: [],
          extractedAt: new Date().toISOString(),
        },
      ],
      vertical: Vertical.HOME_SERVICES,
      siteUrl: "https://example.com",
    });

    expect(result).toHaveLength(1);
    expect(result[0].schemas).toHaveLength(0);
  });

  it("detects existing schema conflicts", () => {
    const result = assembleAllPages({
      classifications: [
        makeClassified("https://example.com/", PageType.HOMEPAGE),
      ],
      extractions: [
        {
          url: "https://example.com/",
          success: true,
          fields: makeFields({ businessName: makeField("Test") }),
          existingSchema: [{ "@type": "Organization", name: "Old Org" }],
          extractedAt: new Date().toISOString(),
        },
      ],
      vertical: Vertical.HOME_SERVICES,
      siteUrl: "https://example.com",
    });

    expect(result[0].hasConflict).toBe(true);
  });
});
