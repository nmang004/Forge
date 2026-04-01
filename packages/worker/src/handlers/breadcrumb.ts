/**
 * Extracts breadcrumb navigation trail from nav[aria-label] or .breadcrumb elements.
 * Output is a JSON stringified array of { name: string, url?: string }.
 */

import { ExtractionSource, type ExtractedField } from "@forge/engine";
import { makeField } from "../confidence.js";

interface BreadcrumbItem {
  name: string;
  url?: string;
}

export class BreadcrumbHandler {
  private items: BreadcrumbItem[] = [];
  private inBreadcrumb = false;
  private inLi = false;
  private currentName = "";
  private currentUrl: string | undefined = undefined;
  private confidence = ExtractionSource.CSS_SELECTOR;
  private found = false;

  /** Handle nav elements — check if it's a breadcrumb nav. */
  onNavElement(el: Element): void {
    if (this.found) return;
    const ariaLabel = el.getAttribute("aria-label") || "";
    if (ariaLabel.toLowerCase().includes("breadcrumb")) {
      this.inBreadcrumb = true;
      this.confidence = ExtractionSource.SEMANTIC_HTML;
      this.items = [];
    }
  }

  /** Handle elements with breadcrumb class (fallback). */
  onBreadcrumbElement(_el: Element): void {
    if (this.found || this.inBreadcrumb) return;
    this.inBreadcrumb = true;
    this.confidence = ExtractionSource.CSS_SELECTOR;
    this.items = [];
  }

  /** Handle li elements inside breadcrumb. */
  onLiElement(_el: Element): void {
    if (this.inBreadcrumb) {
      this.inLi = true;
      this.currentName = "";
      this.currentUrl = undefined;
    }
  }

  /** Handle links inside breadcrumb list items. */
  onAElement(el: Element): void {
    if (this.inBreadcrumb && this.inLi) {
      this.currentUrl = el.getAttribute("href") || undefined;
    }
  }

  /** Handle text inside breadcrumb. */
  onText(text: Text): void {
    if (this.inBreadcrumb && this.inLi) {
      this.currentName += text.text;
    }
  }

  /** Called when an li closes — finalize current breadcrumb item. */
  finalizeLi(): void {
    if (this.inBreadcrumb && this.inLi) {
      const name = this.currentName.trim().replace(/[›»>|/]/g, "").trim();
      if (name) {
        this.items.push({ name, url: this.currentUrl });
      }
      this.inLi = false;
    }
  }

  /** Called when the breadcrumb container closes. */
  finalizeBreadcrumb(): void {
    if (this.inBreadcrumb && this.items.length > 0) {
      this.found = true;
    }
    this.inBreadcrumb = false;
  }

  /** Get extracted breadcrumb field. */
  getResult(): ExtractedField {
    if (this.items.length === 0) {
      return makeField(null, ExtractionSource.CSS_SELECTOR);
    }
    return makeField(JSON.stringify(this.items), this.confidence);
  }
}
