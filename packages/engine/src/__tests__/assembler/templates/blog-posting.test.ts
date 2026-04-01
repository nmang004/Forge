import { describe, it, expect } from "vitest";
import { buildBlogPostingSchema } from "../../../assembler/templates/blog-posting.js";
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

const PAGE_URL = "https://example.com/blog/my-post";
const SITE_URL = "https://example.com";

describe("buildBlogPostingSchema", () => {
  it('returns correct @type "BlogPosting"', () => {
    const fields = makeFields({ articleTitle: makeField("My Blog Post") });
    const result = buildBlogPostingSchema(PAGE_URL, SITE_URL, fields, "Acme Co", "Organization");
    expect(result).not.toBeNull();
    expect(result!["@type"]).toBe("BlogPosting");
  });

  it("includes @id with #article pattern", () => {
    const fields = makeFields({ articleTitle: makeField("My Blog Post") });
    const result = buildBlogPostingSchema(PAGE_URL, SITE_URL, fields, "Acme Co", "Organization");
    expect(result!["@id"]).toBe(`${PAGE_URL}#article`);
  });

  it("returns null when headline (articleTitle) is missing", () => {
    const fields = makeFields();
    const result = buildBlogPostingSchema(PAGE_URL, SITE_URL, fields, "Acme Co", "Organization");
    expect(result).toBeNull();
  });

  it("returns null when headline confidence is below threshold", () => {
    const fields = makeFields({ articleTitle: makeField("Low Confidence", 0.3) });
    const result = buildBlogPostingSchema(PAGE_URL, SITE_URL, fields, "Acme Co", "Organization");
    expect(result).toBeNull();
  });

  it("includes author as Person when articleAuthor is provided", () => {
    const fields = makeFields({
      articleTitle: makeField("My Blog Post"),
      articleAuthor: makeField("Jane Doe"),
    });
    const result = buildBlogPostingSchema(PAGE_URL, SITE_URL, fields, "Acme Co", "Organization");
    const author = result!.author as Record<string, unknown>;
    expect(author["@type"]).toBe("Person");
    expect(author.name).toBe("Jane Doe");
  });

  it("includes publisher with correct subtype", () => {
    const fields = makeFields({ articleTitle: makeField("My Blog Post") });
    const result = buildBlogPostingSchema(PAGE_URL, SITE_URL, fields, "Acme Co", "LegalService");
    const publisher = result!.publisher as Record<string, unknown>;
    expect(publisher["@type"]).toBe("LegalService");
    expect(publisher["@id"]).toBe(`${SITE_URL}#organization`);
    expect(publisher.name).toBe("Acme Co");
  });

  it("omits publisher when businessName is null", () => {
    const fields = makeFields({ articleTitle: makeField("My Blog Post") });
    const result = buildBlogPostingSchema(PAGE_URL, SITE_URL, fields, null, "Organization");
    expect(result!.publisher).toBeUndefined();
  });

  it("includes dates when provided", () => {
    const fields = makeFields({
      articleTitle: makeField("My Blog Post"),
      datePublished: makeField("2024-01-15"),
      dateModified: makeField("2024-02-01"),
    });
    const result = buildBlogPostingSchema(PAGE_URL, SITE_URL, fields, "Acme Co", "Organization");
    expect(result!.datePublished).toBe("2024-01-15");
    expect(result!.dateModified).toBe("2024-02-01");
  });

  it("includes all optional fields when available", () => {
    const fields = makeFields({
      articleTitle: makeField("My Blog Post"),
      imageUrl: makeField("https://example.com/image.jpg"),
      serviceDescription: makeField("A great blog post about plumbing"),
      articleBody: makeField("The full body of the article..."),
      articleAuthor: makeField("John Smith"),
      datePublished: makeField("2024-01-15"),
    });
    const result = buildBlogPostingSchema(PAGE_URL, SITE_URL, fields, "Acme Co", "Organization");
    expect(result!.headline).toBe("My Blog Post");
    expect(result!.image).toBe("https://example.com/image.jpg");
    expect(result!.description).toBe("A great blog post about plumbing");
    expect(result!.articleBody).toBe("The full body of the article...");
  });
});
