/**
 * URL hierarchy analysis for the parent-wins rule.
 * Runs after initial classification to establish parent-child relationships
 * between service area pages. Only mutates the `inheritsFrom` field.
 *
 * Rules (architecture spec Section 5.2):
 * 1. SERVICE_AREA_CHILD pages inherit from their SERVICE_AREA_PARENT
 * 2. Hub/index pages (e.g., /service-areas/ with no city) are NOT parents
 * 3. Only two-level hierarchies supported in v1
 */

import type { ClassifiedURL } from "../types/classification.js";
import { PageType } from "../types/classification.js";
import { isChildUrl, extractPath } from "../utils/url-utils.js";

// ---------------------------------------------------------------------------
// Known directory roots that are hub/index pages when bare
// ---------------------------------------------------------------------------

const HUB_DIRECTORY_NAMES = new Set([
  "service-areas",
  "service-area",
  "areas-we-serve",
  "locations",
  "offices",
  "practice-areas",
  "areas-of-practice",
  "legal-services",
  "attorneys",
  "attorney",
  "lawyers",
  "our-team",
  "team",
  "staff",
  "services",
  "our-services",
]);

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Detect if a URL is a hub/index page (listing page with no entity segment).
 * Hub pages are directory roots like /service-areas/, /attorneys/, /locations/
 * that list child pages but don't represent a specific entity.
 *
 * @param url - The URL to check
 * @returns true if the URL is a hub/index page
 */
export function isHubPage(url: string): boolean {
  const path = extractPath(url).toLowerCase();
  // Strip leading slash, split into segments
  const segments = path.split("/").filter(Boolean);

  // A hub page has exactly one segment that matches a known directory name
  return segments.length === 1 && HUB_DIRECTORY_NAMES.has(segments[0]);
}

/**
 * Analyze classified URLs and establish parent-child relationships
 * for the parent-wins rule. Sets the `inheritsFrom` field on
 * SERVICE_AREA_CHILD pages pointing to their SERVICE_AREA_PARENT.
 *
 * Hub/index pages (e.g., /service-areas/) are skipped as parents.
 * Their children become effective parents and receive schema directly.
 *
 * @param classifications - Array of classified URLs from the pattern matcher
 * @returns The same array with `inheritsFrom` fields set where applicable
 */
export function buildUrlTree(classifications: ClassifiedURL[]): ClassifiedURL[] {
  // Collect all SERVICE_AREA_PARENT pages that are not hub pages
  const parents = classifications.filter(
    (c) =>
      c.pageType === PageType.SERVICE_AREA_PARENT && !isHubPage(c.url)
  );

  // For each SERVICE_AREA_CHILD, find its closest parent
  for (const classification of classifications) {
    if (classification.pageType !== PageType.SERVICE_AREA_CHILD) {
      continue;
    }

    // Find parent candidates: SERVICE_AREA_PARENT pages that are
    // path ancestors of this child URL
    const candidates = parents.filter((p) => isChildUrl(p.url, classification.url));

    if (candidates.length === 0) {
      continue;
    }

    // Pick the closest (most specific) parent — the one with the longest path
    const closestParent = candidates.reduce((best, candidate) => {
      const bestLen = extractPath(best.url).length;
      const candidateLen = extractPath(candidate.url).length;
      return candidateLen > bestLen ? candidate : best;
    });

    classification.inheritsFrom = closestParent.url;
  }

  return classifications;
}

/**
 * Apply parent-wins rule to classified URLs.
 * Alias for buildUrlTree — provided for backward compatibility with exports.
 *
 * @param classifications - Array of classified URLs
 * @returns The same array with parent-wins relationships applied
 */
export function applyParentWins(classifications: ClassifiedURL[]): ClassifiedURL[] {
  return buildUrlTree(classifications);
}
