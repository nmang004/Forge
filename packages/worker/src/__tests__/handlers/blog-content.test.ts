import { describe, it, expect } from "vitest";
import { ExtractionSource } from "@forge/engine";
import { BlogContentHandler } from "../../handlers/blog-content.js";

function makeElement() {
  return {} as unknown as Element;
}

function makeText(text: string, lastInTextNode = true) {
  return { text, lastInTextNode } as unknown as Text;
}

describe("BlogContentHandler", () => {
  it("extracts article body from article element", () => {
    const handler = new BlogContentHandler();
    handler.onArticleElement(makeElement());
    // Simulate enough text (>50 chars)
    handler.onArticleText(makeText("This is a long article body that contains more than fifty characters of text for testing purposes."));
    handler.finalizeArticle();

    const results = handler.getResults();
    expect(results.articleBody).toBeDefined();
    expect(results.articleBody.value).toContain("This is a long article body");
    expect(results.articleBody.source).toBe(ExtractionSource.SEMANTIC_HTML);
  });

  it("ignores article body shorter than 50 characters", () => {
    const handler = new BlogContentHandler();
    handler.onArticleElement(makeElement());
    handler.onArticleText(makeText("Short text."));
    handler.finalizeArticle();

    const results = handler.getResults();
    expect(results.articleBody).toBeUndefined();
  });

  it("caps article body at 5000 characters", () => {
    const handler = new BlogContentHandler();
    handler.onArticleElement(makeElement());
    handler.onArticleText(makeText("x".repeat(6000)));
    handler.finalizeArticle();

    const results = handler.getResults();
    expect(results.articleBody.value).toHaveLength(5000);
  });

  it("extracts h1 as article title", () => {
    const handler = new BlogContentHandler();
    handler.onH1Element(makeElement());
    handler.onH1Text(makeText("My Blog Post Title"));
    handler.finalizeH1();

    const results = handler.getResults();
    expect(results.articleTitle).toBeDefined();
    expect(results.articleTitle.value).toBe("My Blog Post Title");
    expect(results.articleTitle.source).toBe(ExtractionSource.SEMANTIC_HTML);
  });

  it("only captures first h1", () => {
    const handler = new BlogContentHandler();
    handler.onH1Element(makeElement());
    handler.onH1Text(makeText("First Title"));
    handler.finalizeH1();

    handler.onH1Element(makeElement());
    handler.onH1Text(makeText("Second Title"));
    handler.finalizeH1();

    const results = handler.getResults();
    expect(results.articleTitle.value).toBe("First Title");
  });

  it("returns empty object when nothing extracted", () => {
    const handler = new BlogContentHandler();
    const results = handler.getResults();
    expect(Object.keys(results)).toHaveLength(0);
  });

  it("accumulates text across multiple onArticleText calls", () => {
    const handler = new BlogContentHandler();
    handler.onArticleElement(makeElement());
    handler.onArticleText(makeText("First part of the article. ", false));
    handler.onArticleText(makeText("Second part continues with more than enough text to pass the threshold."));
    handler.finalizeArticle();

    const results = handler.getResults();
    expect(results.articleBody).toBeDefined();
    expect(results.articleBody.value).toContain("First part");
    expect(results.articleBody.value).toContain("Second part");
  });
});
