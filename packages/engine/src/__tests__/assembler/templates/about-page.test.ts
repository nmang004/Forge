import { describe, it, expect } from "vitest";
import { buildAboutPageSchema } from "../../../assembler/templates/about-page.js";

const PAGE_URL = "https://example.com/about";
const SITE_URL = "https://example.com";

describe("buildAboutPageSchema", () => {
  it('returns correct @type "AboutPage"', () => {
    const result = buildAboutPageSchema(PAGE_URL, SITE_URL, "Acme Co", null, "Organization", null);
    expect(result).not.toBeNull();
    expect(result!["@type"]).toBe("AboutPage");
  });

  it("includes @id with #about pattern", () => {
    const result = buildAboutPageSchema(PAGE_URL, SITE_URL, "Acme Co", null, "Organization", null);
    expect(result!["@id"]).toBe(`${PAGE_URL}#about`);
  });

  it("formats name as 'About {businessName}'", () => {
    const result = buildAboutPageSchema(PAGE_URL, SITE_URL, "Acme Co", null, "Organization", null);
    expect(result!.name).toBe("About Acme Co");
  });

  it("omits name when businessName is null", () => {
    const result = buildAboutPageSchema(PAGE_URL, SITE_URL, null, null, "Organization", null);
    expect(result!.name).toBeUndefined();
  });

  it("includes about with correct subtype when businessName provided", () => {
    const result = buildAboutPageSchema(PAGE_URL, SITE_URL, "Acme Co", null, "LegalService", null);
    const about = result!.about as Record<string, unknown>;
    expect(about["@type"]).toBe("LegalService");
    expect(about["@id"]).toBe(`${SITE_URL}#organization`);
    expect(about.name).toBe("Acme Co");
  });

  it("omits about when businessName is null", () => {
    const result = buildAboutPageSchema(PAGE_URL, SITE_URL, null, null, "Organization", null);
    expect(result!.about).toBeUndefined();
  });

  it("includes primaryImageOfPage when imageUrl is provided", () => {
    const result = buildAboutPageSchema(PAGE_URL, SITE_URL, "Acme Co", null, "Organization", "https://example.com/team.jpg");
    const image = result!.primaryImageOfPage as Record<string, unknown>;
    expect(image["@type"]).toBe("ImageObject");
    expect(image.contentUrl).toBe("https://example.com/team.jpg");
    expect(image.caption).toBe("Acme Co");
  });

  it("omits primaryImageOfPage when imageUrl is null", () => {
    const result = buildAboutPageSchema(PAGE_URL, SITE_URL, "Acme Co", null, "Organization", null);
    expect(result!.primaryImageOfPage).toBeUndefined();
  });

  it("sets inLanguage to en-US", () => {
    const result = buildAboutPageSchema(PAGE_URL, SITE_URL, "Acme Co", null, "Organization", null);
    expect(result!.inLanguage).toBe("en-US");
  });
});
