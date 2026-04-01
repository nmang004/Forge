import { describe, it, expect } from "vitest";
import { buildContactPageSchema } from "../../../assembler/templates/contact-page.js";

const PAGE_URL = "https://example.com/contact";

describe("buildContactPageSchema", () => {
  it('returns correct @type "ContactPage"', () => {
    const result = buildContactPageSchema(PAGE_URL, "Acme Co", null, null);
    expect(result).not.toBeNull();
    expect(result!["@type"]).toBe("ContactPage");
  });

  it("includes @id with #contact pattern", () => {
    const result = buildContactPageSchema(PAGE_URL, "Acme Co", null, null);
    expect(result!["@id"]).toBe(`${PAGE_URL}#contact`);
  });

  it("formats name as 'Contact {businessName}'", () => {
    const result = buildContactPageSchema(PAGE_URL, "Acme Co", null, null);
    expect(result!.name).toBe("Contact Acme Co");
  });

  it("omits name when businessName is null", () => {
    const result = buildContactPageSchema(PAGE_URL, null, null, null);
    expect(result!.name).toBeUndefined();
  });

  it("includes ContactPoint mentions when phone is valid", () => {
    const result = buildContactPageSchema(PAGE_URL, "Acme Co", null, "(555) 123-4567");
    const mentions = result!.mentions as Record<string, unknown>;
    expect(mentions["@type"]).toBe("ContactPoint");
    expect(mentions.contactType).toBe("Customer support");
    expect(mentions.telephone).toBe("+1-555-123-4567");
  });

  it("omits mentions when phone is null", () => {
    const result = buildContactPageSchema(PAGE_URL, "Acme Co", null, null);
    expect(result!.mentions).toBeUndefined();
  });

  it("omits mentions when phone is invalid", () => {
    const result = buildContactPageSchema(PAGE_URL, "Acme Co", null, "abc");
    expect(result!.mentions).toBeUndefined();
  });

  it("includes potentialAction with ScheduleAction", () => {
    const result = buildContactPageSchema(PAGE_URL, "Acme Co", null, null);
    const action = result!.potentialAction as Record<string, unknown>;
    expect(action["@type"]).toBe("ScheduleAction");
    const target = action.target as Record<string, unknown>;
    expect(target.url).toBe(`${PAGE_URL}#ContactForm`);
  });

  it("includes description when metaDescription is provided", () => {
    const result = buildContactPageSchema(PAGE_URL, "Acme Co", "Get in touch", null);
    expect(result!.description).toBe("Get in touch");
  });
});
