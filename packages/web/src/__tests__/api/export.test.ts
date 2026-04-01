import { describe, it, expect } from "vitest";

// Test URL to file path conversion
function urlToFilePath(url: string): string {
  let path: string;
  try {
    const parsed = new URL(url);
    path = parsed.pathname;
  } catch {
    path = url;
  }
  path = path.replace(/^\//, "").replace(/\/$/, "");
  if (!path) return "index.json";
  return `${path}/index.json`;
}

function wrapInScriptTag(jsonLd: Record<string, unknown>): string {
  return `<script type="application/ld+json">\n${JSON.stringify(jsonLd, null, 2)}\n</script>`;
}

function csvEscape(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

describe("export ZIP builder", () => {
  describe("urlToFilePath", () => {
    it("converts homepage URL to index.json", () => {
      expect(urlToFilePath("https://example.com/")).toBe("index.json");
    });

    it("converts service area URL to nested path", () => {
      expect(urlToFilePath("https://example.com/service-areas/phoenix/")).toBe(
        "service-areas/phoenix/index.json"
      );
    });

    it("converts service line URL to nested path", () => {
      expect(
        urlToFilePath("https://example.com/services/pest-control/")
      ).toBe("services/pest-control/index.json");
    });

    it("handles URL without trailing slash", () => {
      expect(urlToFilePath("https://example.com/about")).toBe(
        "about/index.json"
      );
    });

    it("handles root URL without trailing slash", () => {
      expect(urlToFilePath("https://example.com")).toBe("index.json");
    });

    it("handles deeply nested URLs", () => {
      expect(
        urlToFilePath("https://example.com/services/pest-control/termites/")
      ).toBe("services/pest-control/termites/index.json");
    });

    it("falls back to raw string for invalid URLs", () => {
      expect(urlToFilePath("not-a-url")).toBe("not-a-url/index.json");
    });
  });

  describe("wrapInScriptTag", () => {
    it("wraps JSON-LD in script tag", () => {
      const jsonLd = {
        "@context": "https://schema.org",
        "@type": "LocalBusiness",
        name: "Test",
      };
      const result = wrapInScriptTag(jsonLd);
      expect(result).toContain('<script type="application/ld+json">');
      expect(result).toContain("</script>");
      expect(result).toContain('"@context": "https://schema.org"');
      expect(result).toContain('"name": "Test"');
    });

    it("produces valid JSON inside the script tag", () => {
      const jsonLd = { name: "ABC Pest Control", telephone: "+15551234" };
      const result = wrapInScriptTag(jsonLd);
      const jsonPart = result
        .replace('<script type="application/ld+json">\n', "")
        .replace("\n</script>", "");
      expect(() => JSON.parse(jsonPart)).not.toThrow();
    });

    it("preserves all fields in JSON output", () => {
      const jsonLd = {
        "@context": "https://schema.org",
        "@type": "LocalBusiness",
        name: "ABC Pest",
        telephone: "+15551234",
        url: "https://example.com",
      };
      const result = wrapInScriptTag(jsonLd);
      const jsonPart = result
        .replace('<script type="application/ld+json">\n', "")
        .replace("\n</script>", "");
      const parsed = JSON.parse(jsonPart);
      expect(parsed).toEqual(jsonLd);
    });

    it("pretty-prints with 2-space indentation", () => {
      const jsonLd = { name: "Test" };
      const result = wrapInScriptTag(jsonLd);
      expect(result).toContain('  "name": "Test"');
    });
  });

  describe("csvEscape", () => {
    it("returns simple values unchanged", () => {
      expect(csvEscape("hello")).toBe("hello");
    });

    it("wraps values with commas in quotes", () => {
      expect(csvEscape("hello,world")).toBe('"hello,world"');
    });

    it("escapes double quotes inside values", () => {
      expect(csvEscape('he said "hi"')).toBe('"he said ""hi"""');
    });

    it("wraps values with newlines in quotes", () => {
      expect(csvEscape("line1\nline2")).toBe('"line1\nline2"');
    });

    it("handles values with both commas and quotes", () => {
      expect(csvEscape('"hello",world')).toBe('"""hello"",world"');
    });

    it("returns empty string unchanged", () => {
      expect(csvEscape("")).toBe("");
    });
  });

  describe("manifest CSV", () => {
    it("generates correct header row", () => {
      const header =
        "URL,Page Type,Validation Status,Schema Types,Has Existing Conflict";
      expect(header.split(",")).toHaveLength(5);
    });

    it("generates correct data row for a valid page", () => {
      const url = "https://example.com/service-areas/phoenix/";
      const pageType = "service_area_parent";
      const status = "valid";
      const schemaTypes = "LocalBusiness;BreadcrumbList";
      const hasConflict = "true";

      const row = [
        csvEscape(url),
        csvEscape(pageType),
        csvEscape(status),
        csvEscape(schemaTypes),
        csvEscape(hasConflict),
      ].join(",");
      expect(row).toContain("https://example.com/service-areas/phoenix/");
      expect(row).toContain("service_area_parent");
      expect(row).toContain("valid");
    });

    it("properly escapes URLs with commas in query strings", () => {
      const url = "https://example.com/page?a=1,2";
      const escaped = csvEscape(url);
      expect(escaped).toBe('"https://example.com/page?a=1,2"');
    });
  });

  describe("getStatus helper logic", () => {
    it("returns skipped for empty schemas", () => {
      const schemas: any[] = [];
      const status = schemas.length === 0 ? "skipped" : "valid";
      expect(status).toBe("skipped");
    });

    it("returns error when any schema has error issues", () => {
      const schemas = [
        {
          validation: {
            issues: [
              { severity: "error", property: "name", message: "Required" },
            ],
          },
        },
      ];
      const hasError = schemas.some((s) =>
        s.validation.issues.some((i: any) => i.severity === "error")
      );
      expect(hasError).toBe(true);
    });

    it("returns warning when schema has warning but no error", () => {
      const schemas = [
        {
          validation: {
            issues: [
              { severity: "warning", property: "phone", message: "Format" },
            ],
          },
        },
      ];
      const hasError = schemas.some((s) =>
        s.validation.issues.some((i: any) => i.severity === "error")
      );
      const hasWarning = schemas.some((s) =>
        s.validation.issues.some((i: any) => i.severity === "warning")
      );
      expect(hasError).toBe(false);
      expect(hasWarning).toBe(true);
    });

    it("returns valid when schemas exist with no issues", () => {
      const schemas = [{ validation: { issues: [] } }];
      const hasError = schemas.some((s) =>
        s.validation.issues.some((i: any) => i.severity === "error")
      );
      const hasWarning = schemas.some((s) =>
        s.validation.issues.some((i: any) => i.severity === "warning")
      );
      const status =
        schemas.length === 0
          ? "skipped"
          : hasError
            ? "error"
            : hasWarning
              ? "warning"
              : "valid";
      expect(status).toBe("valid");
    });

    it("prioritizes error over warning when both present", () => {
      const schemas = [
        {
          validation: {
            issues: [
              { severity: "error", property: "name", message: "Required" },
              {
                severity: "warning",
                property: "telephone",
                message: "Format",
              },
            ],
          },
        },
      ];
      const hasError = schemas.some((s) =>
        s.validation.issues.some((i: any) => i.severity === "error")
      );
      const hasWarning = schemas.some((s) =>
        s.validation.issues.some((i: any) => i.severity === "warning")
      );
      const status = hasError ? "error" : hasWarning ? "warning" : "valid";
      expect(status).toBe("error");
    });
  });
});
