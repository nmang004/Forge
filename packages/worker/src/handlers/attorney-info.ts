/**
 * Extracts attorney profile data: name, title/role, and image URL.
 */

import { ExtractionSource, type ExtractedField } from "@forge/engine";
import { makeField } from "../confidence.js";

export class AttorneyInfoHandler {
  private name: ExtractedField | null = null;
  private title: ExtractedField | null = null;
  private imageUrl: ExtractedField | null = null;

  private capturingH1 = false;
  private h1Text = "";
  private h1Found = false;
  private capturingTitle = false;
  private titleText = "";
  private titleFound = false;

  /** Handle h1 — attorney name. */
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

  finalizeH1(): void {
    if (!this.capturingH1) return;
    this.capturingH1 = false;
    this.h1Found = true;
    const trimmed = this.h1Text.trim();
    if (trimmed) {
      this.name = makeField(trimmed, ExtractionSource.SEMANTIC_HTML);
    }
  }

  /** Handle elements with title/designation/role classes. */
  onTitleElement(_el: Element): void {
    if (!this.titleFound) {
      this.capturingTitle = true;
      this.titleText = "";
    }
  }

  onTitleText(text: Text): void {
    if (this.capturingTitle) {
      this.titleText += text.text;
    }
  }

  finalizeTitle(): void {
    if (!this.capturingTitle) return;
    this.capturingTitle = false;
    const trimmed = this.titleText.trim();
    if (trimmed) {
      this.title = makeField(trimmed, ExtractionSource.CSS_SELECTOR);
      this.titleFound = true;
    }
  }

  /** Handle profile/headshot images. */
  onProfileImage(el: Element): void {
    if (!this.imageUrl?.value) {
      const src = el.getAttribute("src");
      if (src) {
        this.imageUrl = makeField(src, ExtractionSource.CSS_SELECTOR);
      }
    }
  }

  /** Handle og:image meta tag as fallback. */
  onOgImage(el: Element): void {
    if (!this.imageUrl?.value) {
      const content = el.getAttribute("content");
      if (content) {
        this.imageUrl = makeField(content, ExtractionSource.CSS_SELECTOR);
      }
    }
  }

  /** Get extracted attorney fields. */
  getResults(): Record<string, ExtractedField> {
    const results: Record<string, ExtractedField> = {};
    if (this.name?.value) results["attorneyName"] = this.name;
    if (this.title?.value) results["attorneyTitle"] = this.title;
    if (this.imageUrl?.value) results["attorneyImageUrl"] = this.imageUrl;
    return results;
  }
}
