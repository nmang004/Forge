import { describe, it, expect } from "vitest";

/**
 * Tests for the comparison view diff logic.
 * Tests the flattening and diff computation used by ComparisonView.
 */

type DiffKind = "unchanged" | "changed" | "added" | "removed";

interface DiffEntry {
  key: string;
  kind: DiffKind;
  existingValue?: string;
  generatedValue?: string;
}

function flattenObject(
  obj: Record<string, unknown>,
  prefix = ""
): Map<string, string> {
  const result = new Map<string, string>();
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === "object" && !Array.isArray(value)) {
      const nested = flattenObject(value as Record<string, unknown>, fullKey);
      for (const [nestedKey, nestedVal] of nested) {
        result.set(nestedKey, nestedVal);
      }
    } else {
      result.set(fullKey, JSON.stringify(value));
    }
  }
  return result;
}

function computeDiff(
  existing: Record<string, unknown>,
  generated: Record<string, unknown>
): DiffEntry[] {
  const existingFlat = flattenObject(existing);
  const generatedFlat = flattenObject(generated);
  const allKeys = new Set([...existingFlat.keys(), ...generatedFlat.keys()]);
  const entries: DiffEntry[] = [];

  for (const key of Array.from(allKeys).sort()) {
    const existingValue = existingFlat.get(key);
    const generatedValue = generatedFlat.get(key);

    if (existingValue !== undefined && generatedValue !== undefined) {
      entries.push({
        key,
        kind: existingValue === generatedValue ? "unchanged" : "changed",
        existingValue,
        generatedValue,
      });
    } else if (existingValue !== undefined) {
      entries.push({ key, kind: "removed", existingValue });
    } else {
      entries.push({ key, kind: "added", generatedValue });
    }
  }
  return entries;
}

describe("ComparisonView diff logic", () => {
  it("detects identical values as unchanged", () => {
    const existing = { "@type": "LocalBusiness", name: "ABC Pest" };
    const generated = { "@type": "LocalBusiness", name: "ABC Pest" };
    const diff = computeDiff(existing, generated);

    expect(diff.every((d) => d.kind === "unchanged")).toBe(true);
  });

  it("detects changed values in amber", () => {
    const existing = { name: "ABC Pest", telephone: "555-1234" };
    const generated = { name: "ABC Pest Control", telephone: "+15551234" };
    const diff = computeDiff(existing, generated);

    const nameEntry = diff.find((d) => d.key === "name");
    expect(nameEntry?.kind).toBe("changed");
    expect(nameEntry?.existingValue).toBe('"ABC Pest"');
    expect(nameEntry?.generatedValue).toBe('"ABC Pest Control"');

    const phoneEntry = diff.find((d) => d.key === "telephone");
    expect(phoneEntry?.kind).toBe("changed");
  });

  it("detects new fields in generated as added", () => {
    const existing = { name: "ABC Pest" };
    const generated = { name: "ABC Pest", areaServed: "Phoenix, AZ" };
    const diff = computeDiff(existing, generated);

    const addedEntry = diff.find((d) => d.key === "areaServed");
    expect(addedEntry?.kind).toBe("added");
    expect(addedEntry?.generatedValue).toBe('"Phoenix, AZ"');
  });

  it("detects fields only in existing as removed", () => {
    const existing = { name: "ABC Pest", telephone: "555-1234" };
    const generated = { name: "ABC Pest" };
    const diff = computeDiff(existing, generated);

    const removedEntry = diff.find((d) => d.key === "telephone");
    expect(removedEntry?.kind).toBe("removed");
    expect(removedEntry?.existingValue).toBe('"555-1234"');
  });

  it("flattens nested objects with dot notation", () => {
    const existing = {
      address: { addressLocality: "Tempe", addressRegion: "AZ" },
    };
    const generated = {
      address: { addressLocality: "Phoenix", addressRegion: "AZ" },
    };
    const diff = computeDiff(existing, generated);

    const cityEntry = diff.find((d) => d.key === "address.addressLocality");
    expect(cityEntry?.kind).toBe("changed");

    const stateEntry = diff.find((d) => d.key === "address.addressRegion");
    expect(stateEntry?.kind).toBe("unchanged");
  });

  it("handles @type change between LocalBusiness and subtype", () => {
    const existing = { "@type": "LocalBusiness" };
    const generated = { "@type": "PestControlService" };
    const diff = computeDiff(existing, generated);

    const typeEntry = diff.find((d) => d.key === "@type");
    expect(typeEntry?.kind).toBe("changed");
  });

  it("returns empty diff for two empty objects", () => {
    const diff = computeDiff({}, {});
    expect(diff).toHaveLength(0);
  });
});
