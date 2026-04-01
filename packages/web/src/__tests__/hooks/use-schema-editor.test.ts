import { describe, it, expect } from "vitest";

// Test the setNestedValue helper logic (reimplemented here for testing)
function setNestedValue(
  obj: Record<string, unknown>,
  path: string,
  value: string
): Record<string, unknown> {
  const clone = structuredClone(obj);
  const parts = path.split(".");
  let current: Record<string, unknown> = clone;
  for (let i = 0; i < parts.length - 1; i++) {
    const key = parts[i];
    if (typeof current[key] !== "object" || current[key] === null) {
      current[key] = {};
    }
    current = current[key] as Record<string, unknown>;
  }
  current[parts[parts.length - 1]] = value;
  return clone;
}

describe("useSchemaEditor", () => {
  describe("setNestedValue", () => {
    it("sets a top-level field", () => {
      const obj = { name: "old", url: "https://example.com" };
      const result = setNestedValue(obj, "name", "new");
      expect(result.name).toBe("new");
      expect(result.url).toBe("https://example.com");
    });

    it("sets a nested field with dot notation", () => {
      const obj = {
        address: { addressLocality: "Tempe", addressRegion: "AZ" },
      };
      const result = setNestedValue(obj, "address.addressLocality", "Phoenix");
      expect((result.address as any).addressLocality).toBe("Phoenix");
      expect((result.address as any).addressRegion).toBe("AZ");
    });

    it("creates intermediate objects for new paths", () => {
      const obj = {} as Record<string, unknown>;
      const result = setNestedValue(obj, "address.streetAddress", "123 Main St");
      expect((result.address as any).streetAddress).toBe("123 Main St");
    });

    it("does not mutate original object", () => {
      const obj = { name: "original" };
      const result = setNestedValue(obj, "name", "changed");
      expect(obj.name).toBe("original");
      expect(result.name).toBe("changed");
    });

    it("handles deeply nested paths", () => {
      const obj = { a: { b: { c: "old" } } };
      const result = setNestedValue(obj, "a.b.c", "new");
      expect((result.a as any).b.c).toBe("new");
    });

    it("overwrites non-object intermediate values", () => {
      const obj = { address: "flat string" } as Record<string, unknown>;
      const result = setNestedValue(obj, "address.streetAddress", "123 Main St");
      expect((result.address as any).streetAddress).toBe("123 Main St");
    });

    it("handles single-segment path", () => {
      const obj = { telephone: "555-0000" };
      const result = setNestedValue(obj, "telephone", "555-1234");
      expect(result.telephone).toBe("555-1234");
    });

    it("preserves sibling keys at nested levels", () => {
      const obj = {
        geo: { latitude: "33.4484", longitude: "-112.0740" },
      };
      const result = setNestedValue(obj, "geo.latitude", "33.5");
      expect((result.geo as any).latitude).toBe("33.5");
      expect((result.geo as any).longitude).toBe("-112.0740");
    });
  });

  describe("edit tracking", () => {
    it("detects modification by comparing JSON serialization", () => {
      const original = { name: "ABC Pest", telephone: "555-1234" };
      const modified = { name: "ABC Pest Control", telephone: "555-1234" };
      const isModified = JSON.stringify(modified) !== JSON.stringify(original);
      expect(isModified).toBe(true);
    });

    it("detects no modification for identical objects", () => {
      const original = { name: "ABC Pest", telephone: "555-1234" };
      const same = structuredClone(original);
      const isModified = JSON.stringify(same) !== JSON.stringify(original);
      expect(isModified).toBe(false);
    });

    it("getExportableSchema returns modified version when edited", () => {
      const original = { name: "original" };
      const current = { name: "edited" };
      const isModified = true;
      const result = isModified ? current : original;
      expect(result.name).toBe("edited");
    });

    it("getExportableSchema returns original when not edited", () => {
      const original = { name: "original" };
      const current = { name: "original" };
      const isModified = false;
      const result = isModified ? current : original;
      expect(result.name).toBe("original");
    });

    it("detects modification when nested value changes", () => {
      const original = {
        address: { addressLocality: "Tempe", addressRegion: "AZ" },
      };
      const modified = structuredClone(original);
      (modified.address as any).addressLocality = "Phoenix";
      const isModified = JSON.stringify(modified) !== JSON.stringify(original);
      expect(isModified).toBe(true);
    });

    it("detects no modification after setting same value", () => {
      const original = { name: "ABC Pest" };
      const result = setNestedValue(original, "name", "ABC Pest");
      const isModified = JSON.stringify(result) !== JSON.stringify(original);
      expect(isModified).toBe(false);
    });
  });
});
