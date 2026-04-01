import { describe, it, expect } from "vitest";
import { validateSchema } from "../../validator/index.js";
import { validateStructure } from "../../validator/structural.js";
import { validateSpecification } from "../../validator/specification.js";
import { Severity } from "../../types/validation.js";

describe("validateStructure", () => {
  it("passes valid schema", () => {
    const result = validateStructure({
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "Test",
    });
    expect(result.valid).toBe(true);
    expect(result.issues).toHaveLength(0);
  });

  it("fails missing @context", () => {
    const result = validateStructure({ "@type": "Organization", name: "Test" });
    expect(result.valid).toBe(false);
    expect(result.issues.some((i) => i.property === "@context")).toBe(true);
  });

  it("fails missing @type", () => {
    const result = validateStructure({ "@context": "https://schema.org", name: "Test" });
    expect(result.valid).toBe(false);
    expect(result.issues.some((i) => i.property === "@type")).toBe(true);
  });

  it("fails wrong @context value", () => {
    const result = validateStructure({
      "@context": "http://schema.org",
      "@type": "Organization",
    });
    expect(result.valid).toBe(false);
  });
});

describe("validateSpecification", () => {
  it("error on missing required property", () => {
    const result = validateSpecification({
      "@context": "https://schema.org",
      "@type": "Organization",
    });
    // Organization requires name
    const nameIssue = result.issues.find((i) => i.property === "name");
    expect(nameIssue).toBeDefined();
    expect(nameIssue!.severity).toBe(Severity.ERROR);
  });

  it("warning on missing recommended property", () => {
    const result = validateSpecification({
      "@context": "https://schema.org",
      "@type": "LocalBusiness",
      name: "Test Biz",
    });
    const addrIssue = result.issues.find((i) => i.property === "address");
    expect(addrIssue).toBeDefined();
    expect(addrIssue!.severity).toBe(Severity.WARNING);
  });

  it("format check passes for valid URL", () => {
    const result = validateSpecification({
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "Test",
      url: "https://example.com",
    });
    const urlIssue = result.issues.find((i) => i.ruleId === "all-url-format");
    expect(urlIssue).toBeUndefined();
  });

  it("format check fails for invalid URL", () => {
    const result = validateSpecification({
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "Test",
      url: "not-a-url",
    });
    const urlIssue = result.issues.find((i) => i.ruleId === "all-url-format");
    expect(urlIssue).toBeDefined();
  });

  it("valid when only warnings/infos exist (no errors)", () => {
    const result = validateSpecification({
      "@context": "https://schema.org",
      "@type": "LocalBusiness",
      name: "Test Biz",
      url: "https://example.com",
    });
    // Has warnings for missing recommended fields, but no errors
    expect(result.valid).toBe(true);
    expect(result.issues.length).toBeGreaterThan(0);
  });
});

describe("validateSchema (combined)", () => {
  it("structurally invalid schema fails without running spec", () => {
    const result = validateSchema({ name: "No context or type" });
    expect(result.valid).toBe(false);
    // Only structural issues, no spec issues
    expect(result.issues.every((i) => i.ruleId.startsWith("structural-"))).toBe(true);
  });

  it("valid schema with all recommended fields passes clean", () => {
    const result = validateSchema({
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "Test Corp",
      url: "https://example.com",
    });
    expect(result.valid).toBe(true);
  });

  it("valid schema with missing recommended fields has warnings", () => {
    const result = validateSchema({
      "@context": "https://schema.org",
      "@type": "LocalBusiness",
      name: "Test Biz",
      url: "https://example.com",
    });
    expect(result.valid).toBe(true);
    expect(result.issues.some((i) => i.severity === Severity.WARNING)).toBe(true);
  });
});
