import { describe, it, expect } from "vitest";
import { ExtractionSource } from "@forge/engine";
import { MetaTagHandler } from "../../handlers/meta-tags.js";

function makeMeta(attrs: Record<string, string>) {
  return {
    getAttribute: (name: string) => attrs[name] ?? null,
  } as unknown as Element;
}

describe("MetaTagHandler", () => {
  it("extracts og:image", () => {
    const handler = new MetaTagHandler();
    handler.onElement(makeMeta({ property: "og:image", content: "https://example.com/img.jpg" }));

    const results = handler.getResults();
    expect(results.imageUrl).toBeDefined();
    expect(results.imageUrl.value).toBe("https://example.com/img.jpg");
    expect(results.imageUrl.source).toBe(ExtractionSource.SEMANTIC_HTML);
  });

  it("extracts article:author from property", () => {
    const handler = new MetaTagHandler();
    handler.onElement(makeMeta({ property: "article:author", content: "Jane Doe" }));

    const results = handler.getResults();
    expect(results.articleAuthor.value).toBe("Jane Doe");
  });

  it("extracts author from name attribute", () => {
    const handler = new MetaTagHandler();
    handler.onElement(makeMeta({ name: "author", content: "John Smith" }));

    const results = handler.getResults();
    expect(results.articleAuthor.value).toBe("John Smith");
  });

  it("extracts article:published_time and article:modified_time", () => {
    const handler = new MetaTagHandler();
    handler.onElement(makeMeta({ property: "article:published_time", content: "2024-01-15T10:00:00Z" }));
    handler.onElement(makeMeta({ property: "article:modified_time", content: "2024-02-20T14:30:00Z" }));

    const results = handler.getResults();
    expect(results.datePublished.value).toBe("2024-01-15T10:00:00Z");
    expect(results.dateModified.value).toBe("2024-02-20T14:30:00Z");
  });

  it("extracts og:video", () => {
    const handler = new MetaTagHandler();
    handler.onElement(makeMeta({ property: "og:video", content: "https://example.com/video.mp4" }));

    const results = handler.getResults();
    expect(results.videoContentUrl.value).toBe("https://example.com/video.mp4");
  });

  it("skips meta tags without content attribute", () => {
    const handler = new MetaTagHandler();
    handler.onElement(makeMeta({ property: "og:image" }));

    const results = handler.getResults();
    expect(Object.keys(results)).toHaveLength(0);
  });

  it("keeps first value when duplicates appear", () => {
    const handler = new MetaTagHandler();
    handler.onElement(makeMeta({ property: "og:image", content: "first.jpg" }));
    handler.onElement(makeMeta({ property: "og:image", content: "second.jpg" }));

    const results = handler.getResults();
    expect(results.imageUrl.value).toBe("first.jpg");
  });

  it("returns empty object when no meta tags matched", () => {
    const handler = new MetaTagHandler();
    handler.onElement(makeMeta({ property: "og:title", content: "Some Title" }));

    const results = handler.getResults();
    expect(Object.keys(results)).toHaveLength(0);
  });
});
