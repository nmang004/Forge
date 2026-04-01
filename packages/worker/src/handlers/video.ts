/**
 * Extracts video metadata from <video>, <source>, <iframe>, and <h1> elements.
 * Detects YouTube/Vimeo embeds. Only used for VIDEO_PAGE pages.
 */

import { ExtractionSource, type ExtractedField } from "@forge/engine";
import { makeField } from "../confidence.js";

export class VideoHandler {
  private videoContentUrl: string | null = null;
  private videoThumbnail: string | null = null;
  private videoName: string | null = null;
  private capturingH1 = false;
  private h1Text = "";
  private h1Found = false;

  /** Handle <video> element — extract src and poster. */
  onVideoElement(el: Element): void {
    if (!this.videoContentUrl) {
      const src = el.getAttribute("src");
      if (src) this.videoContentUrl = src;
    }
    const poster = el.getAttribute("poster");
    if (poster && !this.videoThumbnail) {
      this.videoThumbnail = poster;
    }
  }

  /** Handle <source> element inside <video>. */
  onSourceElement(el: Element): void {
    if (!this.videoContentUrl) {
      const src = el.getAttribute("src");
      if (src) this.videoContentUrl = src;
    }
  }

  /** Handle <iframe> element — detect YouTube/Vimeo embeds. */
  onIframeElement(el: Element): void {
    if (this.videoContentUrl) return;
    const src = el.getAttribute("src");
    if (src && (src.includes("youtube.com") || src.includes("youtu.be") || src.includes("vimeo.com"))) {
      this.videoContentUrl = src;
    }
  }

  /** Handle <h1> element — capture first h1 for video name. */
  onH1Element(_el: Element): void {
    if (!this.h1Found) {
      this.capturingH1 = true;
      this.h1Text = "";
    }
  }

  onH1Text(text: Text): void {
    if (this.capturingH1) this.h1Text += text.text;
  }

  /** Called via el.onEndTag when h1 closes. */
  finalizeH1(): void {
    if (this.capturingH1) {
      this.capturingH1 = false;
      this.h1Found = true;
      const trimmed = this.h1Text.trim();
      if (trimmed) this.videoName = trimmed;
    }
  }

  getResults(): Record<string, ExtractedField> {
    const results: Record<string, ExtractedField> = {};
    if (this.videoContentUrl) results.videoContentUrl = makeField(this.videoContentUrl, ExtractionSource.SEMANTIC_HTML);
    if (this.videoThumbnail) results.videoThumbnail = makeField(this.videoThumbnail, ExtractionSource.SEMANTIC_HTML);
    if (this.videoName) results.videoName = makeField(this.videoName, ExtractionSource.SEMANTIC_HTML);
    return results;
  }
}
