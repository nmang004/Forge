import { describe, it, expect } from "vitest";
import { ExistingSchemaHandler } from "../../handlers/existing-schema.js";

// Helper to simulate HTMLRewriter streaming through the handler
function simulateScript(handler: ExistingSchemaHandler, content: string) {
  handler.onElement({ getAttribute: () => "application/ld+json" } as unknown as Element);
  handler.onText({ text: content, lastInTextNode: true } as unknown as Text);
}

describe("ExistingSchemaHandler", () => {
  it("parses LocalBusiness JSON-LD", () => {
    const handler = new ExistingSchemaHandler();
    simulateScript(handler, JSON.stringify({
      "@type": "LocalBusiness",
      "name": "Acme Pest Control",
      "telephone": "(555) 123-4567",
      "address": {
        "@type": "PostalAddress",
        "streetAddress": "123 Main St",
        "addressLocality": "Phoenix",
        "addressRegion": "AZ",
        "postalCode": "85001",
      },
    }));

    const schemas = handler.getSchemas();
    expect(schemas).toHaveLength(1);
    expect(schemas[0]["@type"]).toBe("LocalBusiness");

    const fields = handler.getFieldsFromSchemas();
    expect(fields["businessName"]?.value).toBe("Acme Pest Control");
    expect(fields["phone"]?.value).toBe("(555) 123-4567");
    expect(fields["streetAddress"]?.value).toBe("123 Main St");
    expect(fields["city"]?.value).toBe("Phoenix");
    expect(fields["state"]?.value).toBe("AZ");
    expect(fields["zip"]?.value).toBe("85001");
    expect(fields["businessName"]?.confidence).toBe(0.95);
  });

  it("handles @graph arrays", () => {
    const handler = new ExistingSchemaHandler();
    simulateScript(handler, JSON.stringify({
      "@graph": [
        { "@type": "Organization", "name": "Acme Corp" },
        { "@type": "WebSite", "name": "Acme Website" },
      ],
    }));

    const schemas = handler.getSchemas();
    expect(schemas).toHaveLength(2);
  });

  it("handles multiple script tags", () => {
    const handler = new ExistingSchemaHandler();
    simulateScript(handler, JSON.stringify({ "@type": "Organization", "name": "Org" }));
    simulateScript(handler, JSON.stringify({ "@type": "LocalBusiness", "name": "Biz" }));

    const schemas = handler.getSchemas();
    expect(schemas).toHaveLength(2);
  });

  it("skips malformed JSON gracefully", () => {
    const handler = new ExistingSchemaHandler();
    simulateScript(handler, "not valid json {{{");

    const schemas = handler.getSchemas();
    expect(schemas).toHaveLength(0);
  });

  it("extracts Person (attorney) fields", () => {
    const handler = new ExistingSchemaHandler();
    simulateScript(handler, JSON.stringify({
      "@type": "Person",
      "name": "Jane Smith",
      "jobTitle": "Senior Partner",
      "image": "https://example.com/jane.jpg",
    }));

    const fields = handler.getFieldsFromSchemas();
    expect(fields["attorneyName"]?.value).toBe("Jane Smith");
    expect(fields["attorneyTitle"]?.value).toBe("Senior Partner");
    expect(fields["attorneyImageUrl"]?.value).toBe("https://example.com/jane.jpg");
  });

  it("extracts sameAs as socialLinks", () => {
    const handler = new ExistingSchemaHandler();
    simulateScript(handler, JSON.stringify({
      "@type": "Organization",
      "name": "Acme",
      "sameAs": ["https://facebook.com/acme", "https://linkedin.com/company/acme"],
    }));

    const fields = handler.getFieldsFromSchemas();
    expect(fields["socialLinks"]?.value).toContain("facebook.com");
  });
});
