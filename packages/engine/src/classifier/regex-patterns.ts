/**
 * Regex classification patterns for URL-to-PageType mapping.
 * Patterns are defined per vertical with priority ordering and
 * base confidence scores. Higher priority patterns are tested first
 * to resolve ambiguous matches.
 */

import { PageType, Vertical } from "../types/classification.js";

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export interface ClassificationPattern {
  /** Human-readable name for debugging and logging */
  name: string;
  /** Regex to test against the URL path (case-insensitive) */
  regex: RegExp;
  /** Resulting page type classification */
  pageType: PageType;
  /** Base confidence score (0-1) before any adjustments */
  baseConfidence: number;
  /** Which vertical this pattern applies to */
  vertical: Vertical | "both";
  /** Higher priority patterns are tested first (resolves overlaps) */
  priority: number;
}

// ---------------------------------------------------------------------------
// Shared patterns (apply to both verticals)
// ---------------------------------------------------------------------------

const SHARED_PATTERNS: ClassificationPattern[] = [
  {
    name: "homepage-root",
    regex: /^\/$/,
    pageType: PageType.HOMEPAGE,
    baseConfidence: 0.95,
    vertical: "both",
    priority: 100,
  },
  {
    name: "homepage-explicit",
    regex: /^\/home\/?$/,
    pageType: PageType.HOMEPAGE,
    baseConfidence: 0.95,
    vertical: "both",
    priority: 100,
  },
  {
    name: "contact-page",
    regex: /^\/contact\b/,
    pageType: PageType.CONTACT_PAGE,
    baseConfidence: 0.90,
    vertical: "both",
    priority: 85,
  },
  {
    name: "about-page",
    regex: /^\/about(?:-us|-our)?\b/,
    pageType: PageType.ABOUT_PAGE,
    baseConfidence: 0.85,
    vertical: "both",
    priority: 80,
  },
  {
    name: "blog-post",
    regex: /^\/blog\/.+/,
    pageType: PageType.BLOG_POST,
    baseConfidence: 0.85,
    vertical: "both",
    priority: 75,
  },
  {
    name: "video-page",
    regex: /^\/videos?\//,
    pageType: PageType.VIDEO_PAGE,
    baseConfidence: 0.80,
    vertical: "both",
    priority: 70,
  },
  {
    name: "utility-common",
    regex: /^\/(careers|reviews|testimonials|gallery|photos|faq|faqs)\/?$/,
    pageType: PageType.UTILITY,
    baseConfidence: 0.90,
    vertical: "both",
    priority: 20,
  },
  {
    name: "utility-legal-compliance",
    regex: /^\/(privacy-policy|terms|terms-of-service|terms-and-conditions|accessibility|sitemap|cookie-policy)\/?$/,
    pageType: PageType.UTILITY,
    baseConfidence: 0.95,
    vertical: "both",
    priority: 10,
  },
];

// ---------------------------------------------------------------------------
// Home services patterns
// ---------------------------------------------------------------------------

const HOME_SERVICES_PATTERNS: ClassificationPattern[] = [
  {
    name: "hs-service-area-child",
    regex: /^\/service-areas\/[^/]+\/[^/]+\/?$/,
    pageType: PageType.SERVICE_AREA_CHILD,
    baseConfidence: 0.90,
    vertical: Vertical.HOME_SERVICES,
    priority: 90,
  },
  {
    name: "hs-service-area-parent",
    regex: /^\/service-areas\/[^/]+\/?$/,
    pageType: PageType.SERVICE_AREA_PARENT,
    baseConfidence: 0.90,
    vertical: Vertical.HOME_SERVICES,
    priority: 85,
  },
  {
    name: "hs-location-page",
    regex: /^\/locations\/[^/]+\/?$/,
    pageType: PageType.LOCATION_PAGE,
    baseConfidence: 0.85,
    vertical: Vertical.HOME_SERVICES,
    priority: 80,
  },
  {
    name: "hs-service-line",
    regex: /^\/services\/[^/]+\/?$/,
    pageType: PageType.SERVICE_LINE,
    baseConfidence: 0.85,
    vertical: Vertical.HOME_SERVICES,
    priority: 75,
  },
  {
    name: "hs-service-line-alt",
    regex: /^\/our-services\/[^/]+\/?$/,
    pageType: PageType.SERVICE_LINE,
    baseConfidence: 0.80,
    vertical: Vertical.HOME_SERVICES,
    priority: 70,
  },
  {
    name: "hs-areas-we-serve-child",
    regex: /^\/areas-we-serve\/[^/]+\/[^/]+\/?$/,
    pageType: PageType.SERVICE_AREA_CHILD,
    baseConfidence: 0.80,
    vertical: Vertical.HOME_SERVICES,
    priority: 62,
  },
  {
    name: "hs-areas-we-serve-parent",
    regex: /^\/areas-we-serve\/[^/]+\/?$/,
    pageType: PageType.SERVICE_AREA_PARENT,
    baseConfidence: 0.80,
    vertical: Vertical.HOME_SERVICES,
    priority: 58,
  },
  {
    name: "hs-service-area-singular-child",
    regex: /^\/service-area\/[^/]+\/[^/]+\/?$/,
    pageType: PageType.SERVICE_AREA_CHILD,
    baseConfidence: 0.80,
    vertical: Vertical.HOME_SERVICES,
    priority: 52,
  },
  {
    name: "hs-service-area-singular-parent",
    regex: /^\/service-area\/[^/]+\/?$/,
    pageType: PageType.SERVICE_AREA_PARENT,
    baseConfidence: 0.80,
    vertical: Vertical.HOME_SERVICES,
    priority: 48,
  },
];

// ---------------------------------------------------------------------------
// Legal patterns
// ---------------------------------------------------------------------------

const LEGAL_PATTERNS: ClassificationPattern[] = [
  {
    name: "legal-practice-area",
    regex: /^\/practice-areas\/[^/]+\/?$/,
    pageType: PageType.PRACTICE_AREA,
    baseConfidence: 0.90,
    vertical: Vertical.LEGAL,
    priority: 90,
  },
  {
    name: "legal-attorney-profile",
    regex: /^\/attorneys\/[^/]+\/?$/,
    pageType: PageType.ATTORNEY_PROFILE,
    baseConfidence: 0.90,
    vertical: Vertical.LEGAL,
    priority: 85,
  },
  {
    name: "legal-attorney-singular",
    regex: /^\/attorney\/[^/]+\/?$/,
    pageType: PageType.ATTORNEY_PROFILE,
    baseConfidence: 0.85,
    vertical: Vertical.LEGAL,
    priority: 83,
  },
  {
    name: "legal-our-team",
    regex: /^\/our-team\/[^/]+\/?$/,
    pageType: PageType.ATTORNEY_PROFILE,
    baseConfidence: 0.85,
    vertical: Vertical.LEGAL,
    priority: 82,
  },
  {
    name: "legal-team",
    regex: /^\/team\/[^/]+\/?$/,
    pageType: PageType.ATTORNEY_PROFILE,
    baseConfidence: 0.80,
    vertical: Vertical.LEGAL,
    priority: 81,
  },
  {
    name: "legal-lawyers",
    regex: /^\/lawyers\/[^/]+\/?$/,
    pageType: PageType.ATTORNEY_PROFILE,
    baseConfidence: 0.85,
    vertical: Vertical.LEGAL,
    priority: 80,
  },
  {
    name: "legal-staff",
    regex: /^\/staff\/[^/]+\/?$/,
    pageType: PageType.ATTORNEY_PROFILE,
    baseConfidence: 0.75,
    vertical: Vertical.LEGAL,
    priority: 78,
  },
  {
    name: "legal-location-page",
    regex: /^\/locations\/[^/]+\/?$/,
    pageType: PageType.LOCATION_PAGE,
    baseConfidence: 0.85,
    vertical: Vertical.LEGAL,
    priority: 75,
  },
  {
    name: "legal-offices",
    regex: /^\/offices\/[^/]+\/?$/,
    pageType: PageType.LOCATION_PAGE,
    baseConfidence: 0.85,
    vertical: Vertical.LEGAL,
    priority: 73,
  },
  {
    name: "legal-areas-of-practice",
    regex: /^\/areas-of-practice\/[^/]+\/?$/,
    pageType: PageType.PRACTICE_AREA,
    baseConfidence: 0.80,
    vertical: Vertical.LEGAL,
    priority: 70,
  },
  {
    name: "legal-legal-services",
    regex: /^\/legal-services\/[^/]+\/?$/,
    pageType: PageType.PRACTICE_AREA,
    baseConfidence: 0.80,
    vertical: Vertical.LEGAL,
    priority: 65,
  },
  {
    name: "legal-service-area-parent",
    regex: /^\/service-areas\/[^/]+\/?$/,
    pageType: PageType.SERVICE_AREA_PARENT,
    baseConfidence: 0.85,
    vertical: Vertical.LEGAL,
    priority: 60,
  },
  {
    name: "legal-service-area-child",
    regex: /^\/service-areas\/[^/]+\/[^/]+\/?$/,
    pageType: PageType.SERVICE_AREA_CHILD,
    baseConfidence: 0.85,
    vertical: Vertical.LEGAL,
    priority: 55,
  },
];

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Get classification patterns for a specific vertical, sorted by priority descending.
 * Includes shared (both-vertical) patterns merged in.
 *
 * @param vertical - The target vertical to get patterns for
 * @returns Sorted array of classification patterns (highest priority first)
 */
export function getPatternsForVertical(vertical: Vertical): ClassificationPattern[] {
  let verticalPatterns: ClassificationPattern[];

  switch (vertical) {
    case Vertical.HOME_SERVICES:
      verticalPatterns = HOME_SERVICES_PATTERNS;
      break;
    case Vertical.LEGAL:
      verticalPatterns = LEGAL_PATTERNS;
      break;
    case Vertical.UNKNOWN:
      // When vertical is unknown, merge both sets
      verticalPatterns = [...HOME_SERVICES_PATTERNS, ...LEGAL_PATTERNS];
      break;
  }

  return [...verticalPatterns, ...SHARED_PATTERNS].sort(
    (a, b) => b.priority - a.priority
  );
}

/**
 * Get home services patterns only (without shared patterns).
 * @returns Home services classification patterns
 */
export function getHomeServicesPatterns(): ClassificationPattern[] {
  return [...HOME_SERVICES_PATTERNS];
}

/**
 * Get legal patterns only (without shared patterns).
 * @returns Legal classification patterns
 */
export function getLegalPatterns(): ClassificationPattern[] {
  return [...LEGAL_PATTERNS];
}

/**
 * Get shared patterns that apply to both verticals.
 * @returns Shared classification patterns
 */
export function getSharedPatterns(): ClassificationPattern[] {
  return [...SHARED_PATTERNS];
}
