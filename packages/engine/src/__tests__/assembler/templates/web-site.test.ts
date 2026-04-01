import { describe, it, expect } from "vitest";
import { buildWebSiteSchema } from "../../../assembler/templates/web-site.js";

const SITE_URL = "https://example.com";

describe("buildWebSiteSchema", () => {
  it('returns correct @type "WebSite"', () => {
    const result = buildWebSiteSchema(SITE_URL, "Acme Co");
    expect(result).not.toBeNull();
    expect(result!["@type"]).toBe("WebSite");
  });

  it("includes @id with #website pattern", () => {
    const result = buildWebSiteSchema(SITE_URL, "Acme Co");
    expect(result!["@id"]).toBe(`${SITE_URL}#website`);
  });

  it("includes name when businessName is provided", () => {
    const result = buildWebSiteSchema(SITE_URL, "Acme Co");
    expect(result!.name).toBe("Acme Co");
  });

  it("omits name when businessName is null", () => {
    const result = buildWebSiteSchema(SITE_URL, null);
    expect(result!.name).toBeUndefined();
  });

  it("always includes url", () => {
    const result = buildWebSiteSchema(SITE_URL, null);
    expect(result!.url).toBe(SITE_URL);
  });
});
