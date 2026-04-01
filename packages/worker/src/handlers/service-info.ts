/**
 * Extracts service name and description from the DOM.
 */

import { ExtractionSource, type ExtractedField } from "@forge/engine";
import { makeField } from "../confidence.js";

const MIN_DESCRIPTION_LENGTH = 50;

export class ServiceInfoHandler {
  private serviceName: ExtractedField | null = null;
  private description: ExtractedField | null = null;

  private capturingH1 = false;
  private h1Text = "";
  private h1Found = false;
  private capturingP = false;
  private pText = "";
  private descriptionFound = false;

  /** Handle h1 — service name. */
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
      this.serviceName = makeField(trimmed, ExtractionSource.SEMANTIC_HTML);
    }
  }

  /** Handle meta[name="description"]. */
  onMetaDescription(el: Element): void {
    const content = el.getAttribute("content");
    if (content && content.trim().length >= MIN_DESCRIPTION_LENGTH) {
      this.description = makeField(content.trim(), ExtractionSource.SEMANTIC_HTML);
      this.descriptionFound = true;
    }
  }

  /** Handle <p> — capture first meaningful paragraph as fallback description. */
  onPElement(_el: Element): void {
    if (!this.descriptionFound) {
      this.capturingP = true;
      this.pText = "";
    }
  }

  onPText(text: Text): void {
    if (this.capturingP) {
      this.pText += text.text;
    }
  }

  finalizeP(): void {
    if (!this.capturingP) return;
    this.capturingP = false;
    const trimmed = this.pText.trim();
    if (trimmed.length >= MIN_DESCRIPTION_LENGTH && !this.descriptionFound) {
      this.description = makeField(trimmed, ExtractionSource.CSS_SELECTOR);
      this.descriptionFound = true;
    }
  }

  /** Get extracted service fields. */
  getResults(): Record<string, ExtractedField> {
    const results: Record<string, ExtractedField> = {};
    if (this.serviceName?.value) results["serviceName"] = this.serviceName;
    if (this.description?.value) results["serviceDescription"] = this.description;
    return results;
  }
}
