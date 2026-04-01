import { describe, it, expect } from "vitest";
import { buildWebPageSchema } from "../../../assembler/templates/web-page.js";

const PAGE_URL = "https://example.com/services/plumbing";
const SITE_URL = "https://example.com";

describe("buildWebPageSchema", () => {
  it('returns correct @type "WebPage"', () => {
    const result = buildWebPageSchema(PAGE_URL, SITE_URL, "Plumbing", null, null);
    expect(result).not.toBeNull();
    expect(result!["@type"]).toBe("WebPage");
  });

  it("includes @id with #webpage pattern", () => {
    const result = buildWebPageSchema(PAGE_URL, SITE_URL, "Plumbing", null, null);
    expect(result!["@id"]).toBe(`${PAGE_URL}#webpage`);
  });

  it("includes isPartOf linking to WebSite", () => {
    const result = buildWebPageSchema(PAGE_URL, SITE_URL, "Plumbing", null, null);
    const isPartOf = result!.isPartOf as Record<string, unknown>;
    expect(isPartOf["@type"]).toBe("WebSite");
    expect(isPartOf["@id"]).toBe(`${SITE_URL}#website`);
  });

  it("includes mainEntity when primaryEntityId is provided", () => {
    const entityId = `${SITE_URL}#organization`;
    const result = buildWebPageSchema(PAGE_URL, SITE_URL, "Plumbing", null, entityId);
    const mainEntity = result!.mainEntity as Record<string, unknown>;
    expect(mainEntity["@id"]).toBe(entityId);
  });

  it("omits mainEntity when primaryEntityId is null", () => {
    const result = buildWebPageSchema(PAGE_URL, SITE_URL, "Plumbing", null, null);
    expect(result!.mainEntity).toBeUndefined();
  });

  it("omits name when pageTitle is null", () => {
    const result = buildWebPageSchema(PAGE_URL, SITE_URL, null, null, null);
    expect(result!.name).toBeUndefined();
  });

  it("includes description when metaDescription is provided", () => {
    const result = buildWebPageSchema(PAGE_URL, SITE_URL, "Title", "A description", null);
    expect(result!.description).toBe("A description");
  });

  it("sets inLanguage to en-US", () => {
    const result = buildWebPageSchema(PAGE_URL, SITE_URL, "Title", null, null);
    expect(result!.inLanguage).toBe("en-US");
  });
});
