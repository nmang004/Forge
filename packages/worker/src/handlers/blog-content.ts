/**
 * Extracts blog article body and title from <article> / post-content
 * containers and <h1> elements. Only used for BLOG_POST pages.
 */

import { ExtractionSource, type ExtractedField } from "@forge/engine";
import { makeField } from "../confidence.js";

export class BlogContentHandler {
  private articleBody: string | null = null;
  private articleTitle: string | null = null;
  private capturingArticle = false;
  private articleText = "";
  private capturingH1 = false;
  private h1Text = "";
  private h1Found = false;

  /** Handle <article> or post-content container elements. */
  onArticleElement(_el: Element): void {
    this.capturingArticle = true;
    this.articleText = "";
  }

  onArticleText(text: Text): void {
    if (this.capturingArticle) {
      this.articleText += text.text;
    }
  }

  /** Called via el.onEndTag when article container closes. */
  finalizeArticle(): void {
    this.capturingArticle = false;
    const trimmed = this.articleText.trim();
    if (trimmed.length > 50 && !this.articleBody) {
      this.articleBody = trimmed.slice(0, 5000); // cap at 5000 chars
    }
  }

  /** Handle <h1> element — capture first h1 for article title. */
  onH1Element(_el: Element): void {
    if (!this.h1Found) {
      this.capturingH1 = true;
      this.h1Text = "";
    }
  }

  onH1Text(text: Text): void {
    if (this.capturingH1) {
      this.h1Text += text.text;
    }
  }

  /** Called via el.onEndTag when h1 closes. */
  finalizeH1(): void {
    if (this.capturingH1) {
      this.capturingH1 = false;
      this.h1Found = true;
      const trimmed = this.h1Text.trim();
      if (trimmed) this.articleTitle = trimmed;
    }
  }

  getResults(): Record<string, ExtractedField> {
    const results: Record<string, ExtractedField> = {};
    if (this.articleBody) results.articleBody = makeField(this.articleBody, ExtractionSource.SEMANTIC_HTML);
    if (this.articleTitle) results.articleTitle = makeField(this.articleTitle, ExtractionSource.SEMANTIC_HTML);
    return results;
  }
}
