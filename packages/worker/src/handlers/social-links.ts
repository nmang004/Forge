/**
 * Extracts social media profile links for the sameAs property.
 * Deduplicates by domain (one link per platform).
 */

import { ExtractionSource, type ExtractedField } from "@forge/engine";
import { makeField } from "../confidence.js";

const SOCIAL_DOMAINS = new Set([
  "facebook.com",
  "linkedin.com",
  "twitter.com",
  "x.com",
  "instagram.com",
  "youtube.com",
  "yelp.com",
  "bbb.org",
  "nextdoor.com",
  "tiktok.com",
]);

function getSocialDomain(href: string): string | null {
  try {
    const url = new URL(href);
    const hostname = url.hostname.toLowerCase().replace(/^www\./, "");
    // Special case: google.com/maps
    if (hostname === "google.com" && url.pathname.startsWith("/maps")) {
      return "google.com/maps";
    }
    if (SOCIAL_DOMAINS.has(hostname)) {
      return hostname;
    }
    return null;
  } catch {
    return null;
  }
}

export class SocialLinksHandler {
  private links: string[] = [];
  private seenDomains = new Set<string>();

  /** Handle anchor elements — check if href is a social profile link. */
  onAElement(el: Element): void {
    const href = el.getAttribute("href");
    if (!href) return;

    const domain = getSocialDomain(href);
    if (domain && !this.seenDomains.has(domain)) {
      this.seenDomains.add(domain);
      this.links.push(href);
    }
  }

  /** Get extracted social links. */
  getLinks(): string[] {
    return this.links;
  }

  /** Get as ExtractedField. */
  getResult(): ExtractedField {
    if (this.links.length === 0) {
      return makeField(null, ExtractionSource.SEMANTIC_HTML);
    }
    return makeField(JSON.stringify(this.links), ExtractionSource.SEMANTIC_HTML);
  }
}
