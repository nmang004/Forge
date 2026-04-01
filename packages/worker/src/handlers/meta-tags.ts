/**
 * Extracts metadata from <meta> tags: OG image, article author,
 * published/modified dates, and video content URL.
 */

import { ExtractionSource, type ExtractedField } from "@forge/engine";
import { makeField } from "../confidence.js";

export class MetaTagHandler {
  private imageUrl: string | null = null;
  private articleAuthor: string | null = null;
  private datePublished: string | null = null;
  private dateModified: string | null = null;
  private videoContentUrl: string | null = null;

  onElement(el: Element): void {
    const property = el.getAttribute("property")?.toLowerCase();
    const name = el.getAttribute("name")?.toLowerCase();
    const content = el.getAttribute("content");
    if (!content) return;

    if (property === "og:image" && !this.imageUrl) {
      this.imageUrl = content;
    } else if ((name === "author" || property === "article:author") && !this.articleAuthor) {
      this.articleAuthor = content;
    } else if (property === "article:published_time" && !this.datePublished) {
      this.datePublished = content;
    } else if (property === "article:modified_time" && !this.dateModified) {
      this.dateModified = content;
    } else if ((property === "og:video" || property === "og:video:url") && !this.videoContentUrl) {
      this.videoContentUrl = content;
    }
  }

  getResults(): Record<string, ExtractedField> {
    const results: Record<string, ExtractedField> = {};
    if (this.imageUrl) results.imageUrl = makeField(this.imageUrl, ExtractionSource.SEMANTIC_HTML);
    if (this.articleAuthor) results.articleAuthor = makeField(this.articleAuthor, ExtractionSource.SEMANTIC_HTML);
    if (this.datePublished) results.datePublished = makeField(this.datePublished, ExtractionSource.SEMANTIC_HTML);
    if (this.dateModified) results.dateModified = makeField(this.dateModified, ExtractionSource.SEMANTIC_HTML);
    if (this.videoContentUrl) results.videoContentUrl = makeField(this.videoContentUrl, ExtractionSource.SEMANTIC_HTML);
    return results;
  }
}
