/**
 * Service keyword classifier for flat-slug URL classification.
 * Maps common service terms to page types without LLM calls.
 * Covers home services and legal verticals.
 */

import { PageType, Vertical } from "../types/classification.js";

// ---------------------------------------------------------------------------
// Home services keywords
// ---------------------------------------------------------------------------

/** Pest control service slugs */
const PEST_KEYWORDS = [
  "pest-control", "pest-management", "exterminator", "exterminators",
  "ant-control", "ant-removal", "ant-exterminator",
  "termite", "termite-control", "termite-treatment", "termite-inspection",
  "mosquito", "mosquito-control", "mosquito-treatment",
  "rodent", "rodent-control", "rodent-removal", "rodent-exterminator",
  "rat-control", "rat-removal", "mouse-control", "mouse-removal",
  "cockroach", "cockroach-control", "roach-control",
  "bed-bug", "bed-bug-control", "bed-bug-removal", "bed-bug-treatment",
  "spider-control", "spider-removal",
  "wasp-control", "wasp-removal", "bee-control", "bee-removal", "bee-wasp-control",
  "flea-control", "flea-tick-control", "tick-control",
  "scorpion-control", "scorpion-removal",
  "cricket-control", "cricket-removal",
  "beetle-control", "beetle-removal",
  "moth-control", "moth-removal",
  "fly-control", "fly-removal",
  "stink-bug", "stink-bug-control",
  "boxelder-bug", "boxelder-bug-control",
  "centipede", "centipede-control", "centipede-millipede-control", "millipede-control",
  "silverfish", "silverfish-control",
  "earwig", "earwig-control",
  "wildlife-removal", "wildlife-control",
  "animal-control", "animal-removal",
  "bird-control", "bird-removal",
  "gopher-control", "mole-control",
  "fumigation", "fumigation-services",
  "stinging-insect", "stinging-insect-control",
];

/** HVAC service slugs */
const HVAC_KEYWORDS = [
  "hvac", "hvac-repair", "hvac-service", "hvac-installation", "hvac-maintenance",
  "air-conditioning", "ac-repair", "ac-installation", "ac-service", "ac-maintenance",
  "heating", "heating-repair", "heating-installation", "heating-service",
  "furnace", "furnace-repair", "furnace-installation", "furnace-replacement",
  "heat-pump", "heat-pump-repair", "heat-pump-installation",
  "cooling", "cooling-repair", "cooling-service",
  "ductwork", "duct-cleaning", "duct-repair",
  "thermostat", "thermostat-installation",
  "indoor-air-quality", "air-quality",
  "ventilation",
];

/** Plumbing service slugs */
const PLUMBING_KEYWORDS = [
  "plumbing", "plumber", "plumbing-repair", "plumbing-service",
  "drain", "drain-cleaning", "drain-repair", "clogged-drain",
  "sewer", "sewer-repair", "sewer-line", "sewer-cleaning",
  "water-heater", "water-heater-repair", "water-heater-installation", "tankless-water-heater",
  "leak-repair", "leak-detection", "water-leak",
  "faucet-repair", "faucet-installation",
  "toilet-repair", "toilet-installation",
  "garbage-disposal", "garbage-disposal-repair",
  "pipe-repair", "pipe-replacement", "repiping",
  "sump-pump", "sump-pump-installation",
  "water-softener", "water-filtration", "water-treatment",
  "gas-line", "gas-line-repair",
  "backflow", "backflow-testing", "backflow-prevention",
];

/** Electrical service slugs */
const ELECTRICAL_KEYWORDS = [
  "electrician", "electrical", "electrical-repair", "electrical-service",
  "wiring", "rewiring", "electrical-wiring",
  "panel-upgrade", "electrical-panel", "breaker-panel",
  "outlet", "outlet-repair", "outlet-installation",
  "lighting", "lighting-installation", "lighting-repair",
  "ceiling-fan", "ceiling-fan-installation",
  "generator", "generator-installation", "generator-repair",
  "ev-charger", "ev-charging", "electric-vehicle-charger",
  "surge-protection", "surge-protector",
  "smoke-detector", "smoke-alarm",
];

/** Roofing service slugs */
const ROOFING_KEYWORDS = [
  "roofing", "roofer", "roof-repair", "roof-replacement", "roof-installation",
  "roof-inspection", "roof-maintenance", "roof-leak",
  "shingle", "shingle-repair", "shingle-replacement",
  "flat-roof", "metal-roof", "tile-roof",
  "gutter", "gutter-repair", "gutter-installation", "gutter-cleaning",
  "siding", "siding-repair", "siding-installation",
];

/** Landscaping service slugs */
const LANDSCAPING_KEYWORDS = [
  "landscaping", "landscape", "landscape-design",
  "lawn-care", "lawn-service", "lawn-maintenance", "lawn-mowing",
  "tree-service", "tree-removal", "tree-trimming", "tree-care",
  "irrigation", "irrigation-repair", "sprinkler", "sprinkler-repair",
  "hardscape", "hardscaping", "patio", "retaining-wall",
  "sod", "sod-installation",
  "mulch", "mulching",
  "garden", "garden-design",
];

/** Other home service slugs */
const OTHER_HOME_KEYWORDS = [
  "cleaning", "house-cleaning", "maid-service", "janitorial",
  "carpet-cleaning", "upholstery-cleaning",
  "pressure-washing", "power-washing",
  "window-cleaning", "window-washing",
  "garage-door", "garage-door-repair", "garage-door-installation",
  "locksmith", "lock-repair", "lock-installation",
  "moving", "movers", "moving-service",
  "painting", "house-painting", "interior-painting", "exterior-painting",
  "flooring", "floor-installation", "hardwood-flooring",
  "remodeling", "renovation", "home-renovation", "kitchen-remodeling", "bathroom-remodeling",
  "handyman", "handyman-service",
  "water-damage", "water-damage-restoration", "flood-damage",
  "fire-damage", "fire-damage-restoration",
  "mold", "mold-removal", "mold-remediation",
  "insulation", "attic-insulation",
  "concrete", "concrete-repair",
  "fence", "fence-installation", "fence-repair", "fencing",
  "pool", "pool-service", "pool-cleaning", "pool-repair",
  "home-inspection",
  "appliance-repair",
  "chimney", "chimney-cleaning", "chimney-repair",
  // Commercial/industry targets (classified as service lines)
  "healthcare-facilities", "hospitals", "medical-facilities",
  "industrial-warehousing", "warehouses",
  "office-buildings",
  "restaurants", "food-service", "food-processing",
  "schools", "universities",
  "retail", "retail-stores", "shopping-centers",
  "hotels", "hospitality", "motels",
  "apartments", "apartment-complex", "multi-family",
  "churches", "worship",
  "daycare", "childcare",
  "nursing-homes", "assisted-living", "senior-living",
  "storage-facilities", "self-storage",
  "eco-friendly-services", "green-services",
  "specialty-services",
  "wood-repair-construction", "wood-repair",
];

// ---------------------------------------------------------------------------
// Legal keywords
// ---------------------------------------------------------------------------

const LEGAL_KEYWORDS = [
  "personal-injury", "car-accident", "car-accidents", "auto-accident",
  "truck-accident", "motorcycle-accident", "pedestrian-accident",
  "slip-and-fall", "premises-liability",
  "wrongful-death", "medical-malpractice",
  "workers-compensation", "workers-comp", "workplace-injury",
  "criminal-defense", "criminal-law", "dui", "dwi", "drug-charges",
  "family-law", "divorce", "child-custody", "child-support", "adoption",
  "estate-planning", "wills", "trusts", "probate",
  "bankruptcy", "chapter-7", "chapter-13",
  "immigration", "immigration-law", "visa",
  "employment-law", "wrongful-termination", "discrimination",
  "real-estate-law", "property-law",
  "business-law", "corporate-law", "contracts",
  "intellectual-property", "trademark", "patent", "copyright",
  "social-security-disability", "disability",
  "nursing-home-abuse", "elder-law",
  "product-liability", "defective-products",
  "insurance-claims", "bad-faith-insurance",
  "civil-litigation", "litigation",
  "mediation", "arbitration",
  "tax-law", "tax-attorney",
];

// ---------------------------------------------------------------------------
// Utility page keywords
// ---------------------------------------------------------------------------

const UTILITY_KEYWORDS = [
  "about", "about-us", "about-me",
  "contact", "contact-us", "get-in-touch",
  "careers", "jobs", "employment", "join-our-team", "hiring",
  "reviews", "testimonials", "customer-reviews",
  "faq", "faqs", "frequently-asked-questions",
  "gallery", "photos", "photo-gallery", "portfolio", "our-work",
  "privacy", "privacy-policy", "terms", "terms-of-service", "terms-and-conditions",
  "accessibility", "sitemap", "cookie-policy",
  "financing", "payment", "payment-options",
  "coupons", "specials", "promotions", "deals", "offers",
  "residential", "commercial", "residential-services", "commercial-services",
  "why-choose-us", "our-guarantee", "our-process",
  "service-areas", "areas-we-serve", "locations",
  "our-team", "meet-the-team", "staff", "team",
  "blog", "news", "resources",
  "free-estimate", "free-quote", "get-a-quote", "request-quote", "schedule",
  "hoa", "hoa-property-management", "property-management",
  "government-buildings",
  "emergency-services",
  "membership", "maintenance-plan", "service-plan",
  "pest-library", "pest-guide", "pest-identification",
  "resource-center", "learning-center", "knowledge-base",
  "where-we-service", "service-area-map",
];

// ---------------------------------------------------------------------------
// Build lookup sets
// ---------------------------------------------------------------------------

const HOME_SERVICE_SET = new Set([
  ...PEST_KEYWORDS, ...HVAC_KEYWORDS, ...PLUMBING_KEYWORDS,
  ...ELECTRICAL_KEYWORDS, ...ROOFING_KEYWORDS, ...LANDSCAPING_KEYWORDS,
  ...OTHER_HOME_KEYWORDS,
]);

const LEGAL_SET = new Set(LEGAL_KEYWORDS);
const UTILITY_SET = new Set(UTILITY_KEYWORDS);

/**
 * Attempt to classify a URL slug using keyword matching.
 * Returns null if no keyword match is found (needs LLM fallback).
 *
 * @param slug - The URL path slug (e.g., "ant-control", "scottsdale/pest-control")
 * @param vertical - The active vertical
 * @returns PageType and confidence, or null if no match
 */
export function classifyByKeyword(
  slug: string,
  vertical: Vertical
): { pageType: PageType; confidence: number } | null {
  const clean = slug.toLowerCase().replace(/^\/+|\/+$/g, "");
  if (!clean) return null;

  const segments = clean.split("/").filter(Boolean);

  // Detect blog-like article slugs — these are long, sentence-like URL paths
  // that should be classified as utility (or caught by exclusion filters)
  for (const seg of segments) {
    if (looksLikeBlogSlug(seg)) {
      return { pageType: PageType.UTILITY, confidence: 0.75 };
    }
  }

  // Single segment — check direct match
  if (segments.length === 1) {
    const seg = segments[0];

    if (UTILITY_SET.has(seg)) {
      return { pageType: PageType.UTILITY, confidence: 0.85 };
    }

    if (vertical === Vertical.LEGAL || vertical === Vertical.UNKNOWN) {
      if (LEGAL_SET.has(seg)) {
        return { pageType: PageType.PRACTICE_AREA, confidence: 0.80 };
      }
    }

    if (vertical === Vertical.HOME_SERVICES || vertical === Vertical.UNKNOWN) {
      if (HOME_SERVICE_SET.has(seg)) {
        return { pageType: PageType.SERVICE_LINE, confidence: 0.80 };
      }
    }

    // Compound slug: "albany-ca-pest-control" has service keyword + state abbr → service area child
    if (containsServiceKeyword(seg, vertical) && containsStateAbbr(seg)) {
      return { pageType: PageType.SERVICE_AREA_CHILD, confidence: 0.70 };
    }

    // Partial service keyword match (slug contains "pest-control" as substring)
    if (containsServiceKeyword(seg, vertical)) {
      return { pageType: PageType.SERVICE_LINE, confidence: 0.65 };
    }

    // County pattern: "alameda-county-california" → service area parent
    if (seg.includes("county")) {
      return { pageType: PageType.SERVICE_AREA_PARENT, confidence: 0.70 };
    }

    return null;
  }

  // Two segments — could be city/service combo or nested service
  if (segments.length === 2) {
    const [first, second] = segments;

    const firstIsService = HOME_SERVICE_SET.has(first) || LEGAL_SET.has(first);
    const secondIsService = HOME_SERVICE_SET.has(second) || LEGAL_SET.has(second);
    const firstIsUtility = UTILITY_SET.has(first);

    // utility/subpage → utility
    if (firstIsUtility) {
      return { pageType: PageType.UTILITY, confidence: 0.80 };
    }

    // service/subservice → service line (e.g., rodent-control/rat-control)
    if (firstIsService && secondIsService) {
      return { pageType: PageType.SERVICE_LINE, confidence: 0.75 };
    }

    // non-service/service → likely city/service (service area child)
    if (!firstIsService && secondIsService) {
      return { pageType: PageType.SERVICE_AREA_CHILD, confidence: 0.75 };
    }

    // Second segment contains a service keyword (compound like "albany-ca-pest-control")
    if (containsServiceKeyword(second, vertical)) {
      return { pageType: PageType.SERVICE_AREA_CHILD, confidence: 0.70 };
    }

    // First contains service keyword + second doesn't → service/city combo
    if (containsServiceKeyword(first, vertical)) {
      return { pageType: PageType.SERVICE_AREA_CHILD, confidence: 0.65 };
    }

    // service/non-service → could be service/city (service area child)
    if (firstIsService && !secondIsService) {
      return { pageType: PageType.SERVICE_AREA_CHILD, confidence: 0.70 };
    }

    return null;
  }

  // Three+ segments — county/city/service patterns
  // e.g., /el-dorado-county-california/cameron-park-ca-pest-control/bed-bug-removal
  if (segments.length >= 3) {
    // If any segment contains a service keyword, it's a service area child
    const hasService = segments.some((s) => containsServiceKeyword(s, vertical) || HOME_SERVICE_SET.has(s) || LEGAL_SET.has(s));
    if (hasService) {
      return { pageType: PageType.SERVICE_AREA_CHILD, confidence: 0.65 };
    }
  }

  return null;
}

/** Two-letter US state abbreviations for compound slug detection. */
const STATE_ABBRS = new Set([
  "al","ak","az","ar","ca","co","ct","de","fl","ga","hi","id","il","in",
  "ia","ks","ky","la","me","md","ma","mi","mn","ms","mo","mt","ne","nv",
  "nh","nj","nm","ny","nc","nd","oh","ok","or","pa","ri","sc","sd","tn",
  "tx","ut","vt","va","wa","wv","wi","wy","dc",
]);

/**
 * Check if a compound slug contains a state abbreviation as a segment.
 * e.g., "albany-ca-pest-control" → true (contains "ca")
 */
function containsStateAbbr(slug: string): boolean {
  const parts = slug.split("-");
  return parts.some((p) => STATE_ABBRS.has(p));
}

/**
 * Check if a slug contains a known service keyword as a substring.
 * e.g., "albany-ca-pest-control" contains "pest-control"
 */
function containsServiceKeyword(slug: string, vertical: Vertical): boolean {
  const serviceSet =
    vertical === Vertical.LEGAL ? LEGAL_SET :
    vertical === Vertical.HOME_SERVICES ? HOME_SERVICE_SET :
    new Set([...HOME_SERVICE_SET, ...LEGAL_SET]);

  for (const keyword of serviceSet) {
    if (slug.includes(keyword)) {
      return true;
    }
  }
  return false;
}

/** Blog/article slug indicators — words that start blog-style titles */
const BLOG_STARTERS = new Set([
  "a", "an", "the", "how", "why", "what", "when", "where", "which",
  "top", "best", "guide", "tips", "ways", "signs", "common", "five",
  "all", "are", "is", "can", "do", "does", "should", "will",
  "everything", "understanding", "complete", "ultimate", "helpful",
  "handy", "easy", "simple", "quick", "important",
  "dangers", "benefits", "reasons", "steps", "facts",
  "new", "just", "help", "dealing", "preventing", "deterring",
]);

/**
 * Detect if a slug looks like a blog article title rather than a service/location page.
 * Blog slugs are long, sentence-like, and often start with articles or question words.
 */
function looksLikeBlogSlug(slug: string): boolean {
  const words = slug.split("-");

  // Short slugs (1-4 words) are almost never blog articles
  if (words.length <= 4) return false;

  // Long slugs (7+ words) that start with blog-like words
  if (words.length >= 7 && BLOG_STARTERS.has(words[0])) return true;

  // Very long slugs (9+ words) are almost always blog articles regardless of starter
  if (words.length >= 9) return true;

  // Slugs containing "guide-to", "ways-to", "tips-for", "how-to"
  const joined = slug;
  if (joined.includes("guide-to") || joined.includes("ways-to") ||
      joined.includes("tips-for") || joined.includes("how-to") ||
      joined.includes("fact-or") || joined.includes("everything-you")) {
    return true;
  }

  return false;
}

/**
 * Get all known service keywords for a vertical (for external use).
 */
export function getServiceKeywords(vertical: Vertical): Set<string> {
  switch (vertical) {
    case Vertical.HOME_SERVICES:
      return HOME_SERVICE_SET;
    case Vertical.LEGAL:
      return LEGAL_SET;
    default:
      return new Set([...HOME_SERVICE_SET, ...LEGAL_SET]);
  }
}
