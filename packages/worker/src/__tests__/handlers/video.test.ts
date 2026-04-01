import { describe, it, expect } from "vitest";
import { ExtractionSource } from "@forge/engine";
import { VideoHandler } from "../../handlers/video.js";

function makeElement(attrs: Record<string, string> = {}) {
  return {
    getAttribute: (name: string) => attrs[name] ?? null,
  } as unknown as Element;
}

function makeText(text: string) {
  return { text, lastInTextNode: true } as unknown as Text;
}

describe("VideoHandler", () => {
  it("extracts video src", () => {
    const handler = new VideoHandler();
    handler.onVideoElement(makeElement({ src: "https://example.com/video.mp4" }));

    const results = handler.getResults();
    expect(results.videoContentUrl).toBeDefined();
    expect(results.videoContentUrl.value).toBe("https://example.com/video.mp4");
    expect(results.videoContentUrl.source).toBe(ExtractionSource.SEMANTIC_HTML);
  });

  it("extracts video poster as thumbnail", () => {
    const handler = new VideoHandler();
    handler.onVideoElement(makeElement({ poster: "https://example.com/thumb.jpg" }));

    const results = handler.getResults();
    expect(results.videoThumbnail).toBeDefined();
    expect(results.videoThumbnail.value).toBe("https://example.com/thumb.jpg");
  });

  it("extracts source element src", () => {
    const handler = new VideoHandler();
    handler.onSourceElement(makeElement({ src: "https://example.com/video.webm" }));

    const results = handler.getResults();
    expect(results.videoContentUrl.value).toBe("https://example.com/video.webm");
  });

  it("prefers video src over source src", () => {
    const handler = new VideoHandler();
    handler.onVideoElement(makeElement({ src: "https://example.com/video.mp4" }));
    handler.onSourceElement(makeElement({ src: "https://example.com/video.webm" }));

    const results = handler.getResults();
    expect(results.videoContentUrl.value).toBe("https://example.com/video.mp4");
  });

  it("extracts YouTube iframe", () => {
    const handler = new VideoHandler();
    handler.onIframeElement(makeElement({ src: "https://www.youtube.com/embed/abc123" }));

    const results = handler.getResults();
    expect(results.videoContentUrl.value).toBe("https://www.youtube.com/embed/abc123");
  });

  it("extracts Vimeo iframe", () => {
    const handler = new VideoHandler();
    handler.onIframeElement(makeElement({ src: "https://player.vimeo.com/video/12345" }));

    const results = handler.getResults();
    expect(results.videoContentUrl.value).toBe("https://player.vimeo.com/video/12345");
  });

  it("ignores non-video iframes", () => {
    const handler = new VideoHandler();
    handler.onIframeElement(makeElement({ src: "https://maps.google.com/embed" }));

    const results = handler.getResults();
    expect(results.videoContentUrl).toBeUndefined();
  });

  it("extracts h1 as video name", () => {
    const handler = new VideoHandler();
    handler.onH1Element(makeElement());
    handler.onH1Text(makeText("How to Fix a Leaky Faucet"));
    handler.finalizeH1();

    const results = handler.getResults();
    expect(results.videoName).toBeDefined();
    expect(results.videoName.value).toBe("How to Fix a Leaky Faucet");
  });

  it("only captures first h1", () => {
    const handler = new VideoHandler();
    handler.onH1Element(makeElement());
    handler.onH1Text(makeText("First"));
    handler.finalizeH1();

    handler.onH1Element(makeElement());
    handler.onH1Text(makeText("Second"));
    handler.finalizeH1();

    const results = handler.getResults();
    expect(results.videoName.value).toBe("First");
  });

  it("returns empty object when nothing extracted", () => {
    const handler = new VideoHandler();
    const results = handler.getResults();
    expect(Object.keys(results)).toHaveLength(0);
  });
});
