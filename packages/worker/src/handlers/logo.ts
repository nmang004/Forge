/**
 * Extracts logo URL from <link rel="icon"> / <link rel="apple-touch-icon">
 * and <img> elements with "logo" in alt or class attributes.
 */

import { ExtractionSource, type ExtractedField } from "@forge/engine";
import { makeField } from "../confidence.js";

export class LogoHandler {
  private logoUrl: string | null = null;
  private logoSource: ExtractionSource = ExtractionSource.CSS_SELECTOR;

  /** Handle <link> elements — prefer icon/apple-touch-icon. */
  onLinkElement(el: Element): void {
    const rel = el.getAttribute("rel")?.toLowerCase();
    if (rel === "icon" || rel === "apple-touch-icon") {
      const href = el.getAttribute("href");
      if (href && !this.logoUrl) {
        this.logoUrl = href;
        this.logoSource = ExtractionSource.SEMANTIC_HTML;
      }
    }
  }

  /** Handle <img> elements — fallback if no link-based logo found. */
  onImgElement(el: Element): void {
    if (this.logoUrl) return; // prefer link-based logo
    const alt = (el.getAttribute("alt") || "").toLowerCase();
    const cls = (el.getAttribute("class") || "").toLowerCase();
    if (alt.includes("logo") || cls.includes("logo")) {
      const src = el.getAttribute("src");
      if (src) {
        this.logoUrl = src;
        this.logoSource = ExtractionSource.CSS_SELECTOR;
      }
    }
  }

  getResults(): Record<string, ExtractedField> {
    if (!this.logoUrl) return {};
    return { logoUrl: makeField(this.logoUrl, this.logoSource) };
  }
}
