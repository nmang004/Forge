/**
 * Core classification engine that matches URLs against regex patterns
 * and assigns PageType classifications with confidence scores.
 * All classification is synchronous — no network calls.
 */

import {
  type ClassifiedURL,
  PageType,
  ClassificationMethod,
  type Vertical,
} from "../types/classification.js";
import { extractPath } from "../utils/url-utils.js";
import { getPatternsForVertical } from "./regex-patterns.js";
import { classifyByKeyword } from "./service-keywords.js";
import { isGeographic, hasStateSuffix, extractCityFromGeoSlug, isCity } from "./geo-detector.js";

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export interface ClassifyUrlOptions {
  /** Active vertical (determines which pattern set to use) */
  vertical: Vertical;
  /** Optional page title for confidence boosting */
  pageTitle?: string;
  /** Optional meta description for confidence boosting */
  metaDescription?: string;
}

// ---------------------------------------------------------------------------
// Confidence boosting keywords
// ---------------------------------------------------------------------------

const SERVICE_KEYWORDS = [
  "pest control", "plumbing", "hvac", "heating", "cooling", "air conditioning",
  "electrical", "roofing", "landscaping", "lawn", "termite", "rodent",
  "exterminator", "drain", "sewer", "water heater", "insulation",
];

const LEGAL_KEYWORDS = [
  "injury", "accident", "defense", "criminal", "family law", "divorce",
  "bankruptcy", "immigration", "employment", "malpractice", "compensation",
  "dui", "dwi", "estate planning", "litigation",
];

/**
 * Apply minor confidence boost when page title reinforces the classification.
 * Returns the adjusted confidence, capped at 1.0.
 */
function applyTitleBoost(
  baseConfidence: number,
  pageType: PageType,
  pageTitle?: string
): number {
  if (!pageTitle) return baseConfidence;

  const titleLower = pageTitle.toLowerCase();
  let boost = 0;

  switch (pageType) {
    case PageType.SERVICE_LINE:
      if (SERVICE_KEYWORDS.some((kw) => titleLower.includes(kw))) {
        boost = 0.05;
      }
      break;
    case PageType.PRACTICE_AREA:
      if (LEGAL_KEYWORDS.some((kw) => titleLower.includes(kw))) {
        boost = 0.05;
      }
      break;
    case PageType.ATTORNEY_PROFILE: {
      // Name-like pattern: two or more capitalized words
      const words = pageTitle.split(/\s+/);
      const capitalizedCount = words.filter(
        (w) => w.length > 1 && w[0] === w[0].toUpperCase() && w[0] !== w[0].toLowerCase()
      ).length;
      if (capitalizedCount >= 2) {
        boost = 0.05;
      }
      break;
    }
    case PageType.SERVICE_AREA_PARENT:
    case PageType.SERVICE_AREA_CHILD: {
      // Title contains a title-cased word that looks like a city name
      const titleWords = pageTitle.split(/\s+/);
      const hasCityLike = titleWords.some(
        (w) =>
          w.length > 2 &&
          w[0] === w[0].toUpperCase() &&
          w[0] !== w[0].toLowerCase() &&
          !COMMON_TITLE_WORDS.has(w.toLowerCase())
      );
      if (hasCityLike) {
        boost = 0.05;
      }
      break;
    }
  }

  return Math.min(1.0, baseConfidence + boost);
}

/** Common title words that are NOT city names (to avoid false boosts). */
const COMMON_TITLE_WORDS = new Set([
  "the", "and", "for", "our", "your", "best", "top", "new", "all",
  "home", "services", "service", "area", "areas", "pest", "control",
  "professional", "commercial", "residential", "local", "affordable",
  "near", "free", "call", "get", "schedule", "today",
]);

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Classify a single URL against the regex pattern set for the given vertical.
 * Returns the highest-priority match. If no pattern matches, returns
 * UNCLASSIFIED with confidence 0.
 *
 * @param url - The URL to classify
 * @param options - Classification options (vertical, optional title/description)
 * @returns A ClassifiedURL with the assigned page type and confidence
 */
export function classifyUrl(
  url: string,
  options: ClassifyUrlOptions
): ClassifiedURL {
  const path = extractPath(url).toLowerCase();
  const patterns = getPatternsForVertical(options.vertical);

  for (const pattern of patterns) {
    if (pattern.regex.test(path)) {
      const confidence = applyTitleBoost(
        pattern.baseConfidence,
        pattern.pageType,
        options.pageTitle
      );

      return {
        url,
        pageType: pattern.pageType,
        confidence,
        method: ClassificationMethod.REGEX,
        pageTitle: options.pageTitle,
        metaDescription: options.metaDescription,
      };
    }
  }

  // Fallback 1: Keyword-based classification (service terms + utility pages)
  const keywordResult = classifyByKeyword(path, options.vertical);
  if (keywordResult) {
    return {
      url,
      pageType: keywordResult.pageType,
      confidence: keywordResult.confidence,
      method: ClassificationMethod.REGEX,
      pageTitle: options.pageTitle,
      metaDescription: options.metaDescription,
    };
  }

  // Fallback 2: Geographic detection (city/state slugs → service area parent)
  const segments = path.split("/").filter(Boolean);
  if (segments.length === 1) {
    const seg = segments[0];
    // "phoenix" or "miami-fl" → service area parent
    if (isGeographic(seg) || hasStateSuffix(seg)) {
      return {
        url,
        pageType: PageType.SERVICE_AREA_PARENT,
        confidence: 0.70,
        method: ClassificationMethod.REGEX,
        pageTitle: options.pageTitle,
        metaDescription: options.metaDescription,
      };
    }
  } else if (segments.length === 2) {
    const [first, second] = segments;
    // "phoenix/pest-control" or "pest-control/phoenix" → service area child
    if (isGeographic(first) || hasStateSuffix(first)) {
      return {
        url,
        pageType: PageType.SERVICE_AREA_CHILD,
        confidence: 0.70,
        method: ClassificationMethod.REGEX,
        pageTitle: options.pageTitle,
        metaDescription: options.metaDescription,
      };
    }
    if (isGeographic(second) || hasStateSuffix(second)) {
      return {
        url,
        pageType: PageType.SERVICE_AREA_CHILD,
        confidence: 0.65,
        method: ClassificationMethod.REGEX,
        pageTitle: options.pageTitle,
        metaDescription: options.metaDescription,
      };
    }
  }

  return {
    url,
    pageType: PageType.UNCLASSIFIED,
    confidence: 0,
    method: ClassificationMethod.REGEX,
    pageTitle: options.pageTitle,
    metaDescription: options.metaDescription,
  };
}

/**
 * Classify a batch of URLs against the regex pattern set.
 * Primary entry point for the classification phase before tree building.
 *
 * @param urls - Array of URLs to classify
 * @param options - Classification options (vertical, optional title/description)
 * @returns Array of ClassifiedURL objects in the same order as input
 */
export function classifyUrls(
  urls: string[],
  options: ClassifyUrlOptions
): ClassifiedURL[] {
  return urls.map((url) => classifyUrl(url, options));
}
