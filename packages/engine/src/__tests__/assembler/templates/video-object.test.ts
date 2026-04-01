import { describe, it, expect } from "vitest";
import { buildVideoObjectSchema } from "../../../assembler/templates/video-object.js";
import { ExtractionSource, type ExtractedField, type ExtractedFields } from "../../../types/extraction.js";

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
    logoUrl: emptyField(),
    imageUrl: emptyField(),
    geoLatitude: emptyField(),
    geoLongitude: emptyField(),
    hasMapUrl: emptyField(),
    datePublished: emptyField(),
    dateModified: emptyField(),
    articleBody: emptyField(),
    articleAuthor: emptyField(),
    articleTitle: emptyField(),
    videoName: emptyField(),
    videoThumbnail: emptyField(),
    videoContentUrl: emptyField(),
    videoUploadDate: emptyField(),
    ...overrides,
  };
}

const PAGE_URL = "https://example.com/videos/how-to-fix-a-leak";
const SITE_URL = "https://example.com";

describe("buildVideoObjectSchema", () => {
  it('returns correct @type "VideoObject"', () => {
    const fields = makeFields({ videoName: makeField("How to Fix a Leak") });
    const result = buildVideoObjectSchema(PAGE_URL, SITE_URL, fields, "Acme Co", "Organization");
    expect(result).not.toBeNull();
    expect(result!["@type"]).toBe("VideoObject");
  });

  it("includes @id with #video pattern", () => {
    const fields = makeFields({ videoName: makeField("How to Fix a Leak") });
    const result = buildVideoObjectSchema(PAGE_URL, SITE_URL, fields, "Acme Co", "Organization");
    expect(result!["@id"]).toBe(`${PAGE_URL}#video`);
  });

  it("returns null when name (videoName) is missing", () => {
    const fields = makeFields();
    const result = buildVideoObjectSchema(PAGE_URL, SITE_URL, fields, "Acme Co", "Organization");
    expect(result).toBeNull();
  });

  it("returns null when name confidence is below threshold", () => {
    const fields = makeFields({ videoName: makeField("Low Confidence", 0.3) });
    const result = buildVideoObjectSchema(PAGE_URL, SITE_URL, fields, "Acme Co", "Organization");
    expect(result).toBeNull();
  });

  it("includes publisher with correct subtype", () => {
    const fields = makeFields({ videoName: makeField("How to Fix a Leak") });
    const result = buildVideoObjectSchema(PAGE_URL, SITE_URL, fields, "Acme Co", "Plumber");
    const publisher = result!.publisher as Record<string, unknown>;
    expect(publisher["@type"]).toBe("Plumber");
    expect(publisher["@id"]).toBe(`${SITE_URL}#organization`);
    expect(publisher.name).toBe("Acme Co");
  });

  it("omits publisher when businessName is null", () => {
    const fields = makeFields({ videoName: makeField("How to Fix a Leak") });
    const result = buildVideoObjectSchema(PAGE_URL, SITE_URL, fields, null, "Organization");
    expect(result!.publisher).toBeUndefined();
  });

  it("includes mainEntityOfPage with WebPage", () => {
    const fields = makeFields({ videoName: makeField("How to Fix a Leak") });
    const result = buildVideoObjectSchema(PAGE_URL, SITE_URL, fields, "Acme Co", "Organization");
    const mainEntity = result!.mainEntityOfPage as Record<string, unknown>;
    expect(mainEntity["@type"]).toBe("WebPage");
    expect(mainEntity.url).toBe(PAGE_URL);
  });

  it("includes all optional fields when available", () => {
    const fields = makeFields({
      videoName: makeField("How to Fix a Leak"),
      serviceDescription: makeField("Learn how to fix a common household leak"),
      videoThumbnail: makeField("https://example.com/thumb.jpg"),
      videoUploadDate: makeField("2024-03-15"),
      videoContentUrl: makeField("https://example.com/video.mp4"),
    });
    const result = buildVideoObjectSchema(PAGE_URL, SITE_URL, fields, "Acme Co", "Organization");
    expect(result!.name).toBe("How to Fix a Leak");
    expect(result!.description).toBe("Learn how to fix a common household leak");
    expect(result!.thumbnailUrl).toBe("https://example.com/thumb.jpg");
    expect(result!.uploadDate).toBe("2024-03-15");
    expect(result!.contentUrl).toBe("https://example.com/video.mp4");
  });
});
