import { describe, it, expect } from "vitest";
import { wrapInGraph, wrapSingleEntity } from "../../utils/graph-wrapper.js";

describe("wrapInGraph", () => {
  it("wraps multiple entities in @graph with @context", () => {
    const entities = [
      { "@type": "LocalBusiness", name: "Test" },
      { "@type": "WebPage", url: "https://example.com" },
    ];
    const result = wrapInGraph(entities);
    expect(result["@context"]).toBe("https://schema.org");
    expect(result["@graph"]).toHaveLength(2);
    expect((result["@graph"] as unknown[])[0]).toEqual(entities[0]);
  });

  it("wraps single entity in @graph", () => {
    const result = wrapInGraph([{ "@type": "Service", name: "Test" }]);
    expect(result["@graph"]).toHaveLength(1);
  });

  it("returns empty @graph for empty input", () => {
    const result = wrapInGraph([]);
    expect(result["@graph"]).toHaveLength(0);
  });
});

describe("wrapSingleEntity", () => {
  it("adds @context to a single entity", () => {
    const entity = { "@type": "LocalBusiness", name: "Test" };
    const result = wrapSingleEntity(entity);
    expect(result["@context"]).toBe("https://schema.org");
    expect(result["@type"]).toBe("LocalBusiness");
    expect(result["name"]).toBe("Test");
  });
});
