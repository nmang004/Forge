/**
 * Extracts business name, address, phone, and hours from the DOM.
 * Uses HTMLRewriter streaming handlers with priority-based confidence scoring.
 */

import { ExtractionSource, type ExtractedField } from "@forge/engine";
import { makeField } from "../confidence.js";

const PHONE_REGEX = /(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/;
const ADDRESS_REGEX = /\d+\s+[\w\s]+(?:St|Ave|Blvd|Dr|Rd|Ln|Way|Ct|Pl|Cir|Street|Avenue|Boulevard|Drive|Road|Lane)\.?/i;

export class BusinessInfoHandler {
  private businessName: ExtractedField | null = null;
  private phone: ExtractedField | null = null;
  private address: ExtractedField | null = null;
  private hours: ExtractedField | null = null;

  private h1Found = false;
  private capturingH1 = false;
  private h1Text = "";
  private capturingAddress = false;
  private addressText = "";
  private capturingFooter = false;
  private footerText = "";
  private capturingHours = false;
  private hoursText = "";

  /** Handle h1 element — capture first h1 for business name. */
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
    if (!this.capturingH1) return;
    this.capturingH1 = false;
    this.h1Found = true;
    const trimmed = this.h1Text.trim();
    if (trimmed) {
      this.businessName = makeField(trimmed, ExtractionSource.SEMANTIC_HTML);
    }
  }

  /** Handle meta[property="og:site_name"]. */
  onOgSiteName(el: Element): void {
    const content = el.getAttribute("content");
    if (content && !this.businessName?.value) {
      this.businessName = makeField(content, ExtractionSource.CSS_SELECTOR);
    }
  }

  /** Handle <address> element. */
  onAddressElement(_el: Element): void {
    this.capturingAddress = true;
    this.addressText = "";
  }

  onAddressText(text: Text): void {
    if (this.capturingAddress) {
      this.addressText += text.text;
    }
  }

  finalizeAddress(): void {
    if (!this.capturingAddress) return;
    this.capturingAddress = false;
    const trimmed = this.addressText.trim().replace(/\s+/g, " ");
    if (trimmed) {
      this.address = makeField(trimmed, ExtractionSource.SEMANTIC_HTML);
    }
  }

  /** Handle a[href^="tel:"] — extract phone from tel link. */
  onTelLink(el: Element): void {
    const href = el.getAttribute("href");
    if (href) {
      const phone = href.replace(/^tel:\s*/, "").trim();
      if (phone && !this.phone?.value) {
        this.phone = makeField(phone, ExtractionSource.SEMANTIC_HTML);
      }
    }
  }

  /** Handle <footer> element — scan for address/phone patterns. */
  onFooterElement(_el: Element): void {
    this.capturingFooter = true;
    this.footerText = "";
  }

  onFooterText(text: Text): void {
    if (this.capturingFooter) {
      this.footerText += text.text;
    }
  }

  finalizeFooter(): void {
    if (!this.capturingFooter) return;
    this.capturingFooter = false;
    this.extractFromFooter();
  }

  /** Handle elements with hours/schedule classes. */
  onHoursElement(_el: Element): void {
    this.capturingHours = true;
    this.hoursText = "";
  }

  onHoursText(text: Text): void {
    if (this.capturingHours) {
      this.hoursText += text.text;
    }
  }

  finalizeHours(): void {
    if (!this.capturingHours) return;
    this.capturingHours = false;
    const trimmed = this.hoursText.trim().replace(/\s+/g, " ");
    if (trimmed && !this.hours?.value) {
      this.hours = makeField(trimmed, ExtractionSource.CSS_SELECTOR);
    }
  }

  private extractFromFooter(): void {
    const text = this.footerText.trim();

    if (!this.phone?.value) {
      const phoneMatch = PHONE_REGEX.exec(text);
      if (phoneMatch) {
        this.phone = makeField(phoneMatch[0], ExtractionSource.TEXT_PATTERN);
      }
    }

    if (!this.address?.value) {
      const addrMatch = ADDRESS_REGEX.exec(text);
      if (addrMatch) {
        this.address = makeField(addrMatch[0].trim(), ExtractionSource.TEXT_PATTERN);
      }
    }
  }

  /** Get all extracted business info fields. */
  getResults(): Record<string, ExtractedField> {
    const results: Record<string, ExtractedField> = {};
    if (this.businessName?.value) results["businessName"] = this.businessName;
    if (this.phone?.value) results["phone"] = this.phone;
    if (this.address?.value) results["streetAddress"] = this.address;
    if (this.hours?.value) results["hours"] = this.hours;
    return results;
  }
}
