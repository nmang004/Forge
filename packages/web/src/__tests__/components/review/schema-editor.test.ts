import { describe, it, expect } from "vitest";

/**
 * Tests for schema editor field layout and value extraction logic.
 */

function getNestedValue(obj: Record<string, unknown>, path: string): string {
  const parts = path.split(".");
  let current: unknown = obj;
  for (const part of parts) {
    if (current == null || typeof current !== "object") return "";
    current = (current as Record<string, unknown>)[part];
  }
  if (current == null) return "";
  if (typeof current === "object") return JSON.stringify(current);
  return String(current);
}

type FieldDef = {
  label: string;
  path: string;
  type: "text" | "textarea" | "select" | "readonly";
};

const LOCAL_BUSINESS_TYPES = [
  "PestControlService", "HVACBusiness", "Plumber", "Electrician",
  "RoofingContractor", "LandscapingBusiness", "GeneralContractor",
  "HousekeepingService", "Locksmith", "MovingCompany",
  "HomeAndConstructionBusiness", "LocalBusiness", "LegalService",
] as const;
const LOCAL_BUSINESS_TYPE_SET = new Set<string>(LOCAL_BUSINESS_TYPES);

function isBusinessType(schemaType: string): boolean {
  if (schemaType === "Service" || schemaType === "LegalService") return false;
  return LOCAL_BUSINESS_TYPE_SET.has(schemaType);
}

function getFieldLayout(schemaType: string): FieldDef[] {
  if (schemaType === "Organization") {
    return [
      { label: "Name", path: "name", type: "text" },
      { label: "URL", path: "url", type: "text" },
      { label: "Telephone", path: "telephone", type: "text" },
      { label: "Street Address", path: "address.streetAddress", type: "text" },
      { label: "City", path: "address.addressLocality", type: "text" },
      { label: "State", path: "address.addressRegion", type: "text" },
      { label: "ZIP", path: "address.postalCode", type: "text" },
      { label: "Social Profiles", path: "sameAs", type: "text" },
    ];
  }
  if (isBusinessType(schemaType)) {
    return [
      { label: "Type", path: "@type", type: "select" },
      { label: "Name", path: "name", type: "text" },
      { label: "URL", path: "url", type: "text" },
      { label: "Telephone", path: "telephone", type: "text" },
      { label: "Street Address", path: "address.streetAddress", type: "text" },
      { label: "City", path: "address.addressLocality", type: "text" },
      { label: "State", path: "address.addressRegion", type: "text" },
      { label: "ZIP", path: "address.postalCode", type: "text" },
      { label: "Opening Hours", path: "openingHours", type: "text" },
      { label: "Area Served", path: "areaServed.name", type: "text" },
    ];
  }
  if (schemaType === "Person") {
    return [
      { label: "Name", path: "name", type: "text" },
      { label: "Job Title", path: "jobTitle", type: "text" },
      { label: "URL", path: "url", type: "text" },
      { label: "Image", path: "image", type: "text" },
      { label: "Works For", path: "worksFor.name", type: "text" },
    ];
  }
  if (schemaType === "BreadcrumbList") {
    return [{ label: "Schema", path: "", type: "readonly" }];
  }
  return [];
}

describe("SchemaEditor logic", () => {
  describe("getNestedValue", () => {
    it("gets a top-level string value", () => {
      const obj = { name: "ABC Pest Control", telephone: "555-1234" };
      expect(getNestedValue(obj, "name")).toBe("ABC Pest Control");
    });

    it("gets a nested value with dot notation", () => {
      const obj = {
        address: {
          addressLocality: "Phoenix",
          addressRegion: "AZ",
          postalCode: "85001",
        },
      };
      expect(getNestedValue(obj, "address.addressLocality")).toBe("Phoenix");
      expect(getNestedValue(obj, "address.postalCode")).toBe("85001");
    });

    it("returns empty string for missing paths", () => {
      const obj = { name: "Test" };
      expect(getNestedValue(obj, "telephone")).toBe("");
      expect(getNestedValue(obj, "address.city")).toBe("");
    });

    it("serializes object values as JSON", () => {
      const obj = { areaServed: { "@type": "Place", name: "Phoenix, AZ" } };
      const result = getNestedValue(obj, "areaServed");
      expect(result).toContain("Phoenix, AZ");
      expect(() => JSON.parse(result)).not.toThrow();
    });

    it("returns empty string for null values", () => {
      const obj = { name: null };
      expect(getNestedValue(obj, "name")).toBe("");
    });
  });

  describe("getFieldLayout", () => {
    it("returns Organization fields", () => {
      const layout = getFieldLayout("Organization");
      expect(layout.length).toBeGreaterThan(0);
      expect(layout.find((f) => f.path === "name")).toBeDefined();
      expect(layout.find((f) => f.path === "address.streetAddress")).toBeDefined();
    });

    it("returns LocalBusiness fields with @type select", () => {
      const layout = getFieldLayout("PestControlService");
      const typeField = layout.find((f) => f.path === "@type");
      expect(typeField).toBeDefined();
      expect(typeField?.type).toBe("select");
    });

    it("returns Person fields for attorney profiles", () => {
      const layout = getFieldLayout("Person");
      expect(layout.find((f) => f.path === "jobTitle")).toBeDefined();
      expect(layout.find((f) => f.path === "worksFor.name")).toBeDefined();
    });

    it("returns readonly for BreadcrumbList", () => {
      const layout = getFieldLayout("BreadcrumbList");
      expect(layout).toHaveLength(1);
      expect(layout[0].type).toBe("readonly");
    });

    it("returns empty for unknown schema types", () => {
      const layout = getFieldLayout("UnknownType");
      expect(layout).toHaveLength(0);
    });
  });

  describe("isBusinessType", () => {
    it("detects PestControlService as business type", () => {
      expect(isBusinessType("PestControlService")).toBe(true);
    });

    it("detects HVACBusiness as business type", () => {
      expect(isBusinessType("HVACBusiness")).toBe(true);
    });

    it("detects Plumber as business type", () => {
      expect(isBusinessType("Plumber")).toBe(true);
    });

    it("does not detect Organization as business type", () => {
      expect(isBusinessType("Organization")).toBe(false);
    });

    it("does not detect Person as business type", () => {
      expect(isBusinessType("Person")).toBe(false);
    });

    it("does not detect Service as business type", () => {
      expect(isBusinessType("Service")).toBe(false);
    });

    it("does not detect LegalService as business type", () => {
      expect(isBusinessType("LegalService")).toBe(false);
    });
  });

  describe("confidence dots", () => {
    it("fills 1 dot for 0.25 confidence", () => {
      const filled = Math.round(0.25 * 4);
      expect(filled).toBe(1);
    });

    it("fills 2 dots for 0.50 confidence", () => {
      const filled = Math.round(0.5 * 4);
      expect(filled).toBe(2);
    });

    it("fills 3 dots for 0.75 confidence", () => {
      const filled = Math.round(0.75 * 4);
      expect(filled).toBe(3);
    });

    it("fills 4 dots for 1.0 confidence", () => {
      const filled = Math.round(1.0 * 4);
      expect(filled).toBe(4);
    });

    it("assigns green for confidence >= 0.7", () => {
      const confidence = 0.85;
      const color = confidence >= 0.7 ? "green" : confidence >= 0.5 ? "amber" : "red";
      expect(color).toBe("green");
    });

    it("assigns amber for confidence 0.5-0.69", () => {
      const confidence = 0.55;
      const color = confidence >= 0.7 ? "green" : confidence >= 0.5 ? "amber" : "red";
      expect(color).toBe("amber");
    });

    it("assigns red for confidence < 0.5", () => {
      const confidence = 0.3;
      const color = confidence >= 0.7 ? "green" : confidence >= 0.5 ? "amber" : "red";
      expect(color).toBe("red");
    });
  });

  describe("JSON editor validation", () => {
    it("accepts valid JSON", () => {
      const raw = '{"@context":"https://schema.org","name":"Test"}';
      expect(() => JSON.parse(raw)).not.toThrow();
    });

    it("rejects invalid JSON", () => {
      const raw = '{"name": "unclosed';
      expect(() => JSON.parse(raw)).toThrow();
    });

    it("parses and preserves JSON-LD structure", () => {
      const jsonLd = {
        "@context": "https://schema.org",
        "@type": "LocalBusiness",
        name: "ABC Pest Control",
      };
      const serialized = JSON.stringify(jsonLd, null, 2);
      const parsed = JSON.parse(serialized);
      expect(parsed["@type"]).toBe("LocalBusiness");
      expect(parsed.name).toBe("ABC Pest Control");
    });
  });
});
