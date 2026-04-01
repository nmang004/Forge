/**
 * URL exclusion filter for removing blog, resource, and utility URLs
 * before classification begins. Implements architecture spec Section 3.0.
 *
 * Pattern matching is case-insensitive substring matching against the URL path.
 * Patterns that include "/" delimiters (e.g., "/blog/") naturally prevent false
 * positives on most real URLs. Patterns without leading slashes match as plain
 * substrings — callers opting into those accept broader matching.
 */

import { extractPath } from "../utils/url-utils.js";

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export interface ExclusionFilterOptions {
  /** Custom patterns to match against URL paths. Merged with defaults unless useDefaults is false. */
  patterns?: string[];
  /** Whether to include default exclusion patterns. Default: true */
  useDefaults?: boolean;
}

export interface ExclusionFilterResult {
  /** URLs that passed the filter (not excluded) */
  actionableUrls: string[];
  /** URLs that were filtered out */
  excludedUrls: string[];
  /** Map of pattern to count of URLs it excluded (first match wins per URL) */
  excludedByPattern: Record<string, number>;
  /** Total number of input URLs */
  totalInput: number;
  /** Total number of excluded URLs */
  totalExcluded: number;
  /** Total number of actionable URLs */
  totalActionable: number;
}

// ---------------------------------------------------------------------------
// Default patterns (architecture spec Section 3.0)
// ---------------------------------------------------------------------------

/**
 * Default URL path exclusion patterns. These are matched as case-insensitive
 * substrings against the URL path. Patterns with "/" delimiters prevent
 * false positives on most real service/location URLs.
 */
export const DEFAULT_EXCLUSION_PATTERNS: string[] = [
  "/resources/",
  "/resource/",
  "/news/",
  "/press/",
  "/tag/",
  "/tags/",
  "/category/",
  "/categories/",
  "/author/",
  "/authors/",
  "/page/",
  "/p/",
  "/search/",
  "/privacy-policy",
  "/terms-of-service",
  "/terms-and-conditions",
  "/sitemap",
  "/accessibility",
  "/wp-content/",
  "/wp-admin/",
  "/feed/",
  "/cdn-cgi/",
  "/articles/",
  "/article/",
  "/pest-library/",
];

// ---------------------------------------------------------------------------
// Filter implementation
// ---------------------------------------------------------------------------

/**
 * Build the effective pattern list from options, merging custom patterns
 * with defaults if useDefaults is true (the default).
 */
function buildPatternList(options: ExclusionFilterOptions): string[] {
  const useDefaults = options.useDefaults !== false;
  const customs = options.patterns ?? [];

  if (!useDefaults) {
    return customs;
  }

  // Merge defaults + customs, deduplicate
  const seen = new Set<string>();
  const result: string[] = [];

  for (const p of [...DEFAULT_EXCLUSION_PATTERNS, ...customs]) {
    const lower = p.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      result.push(p);
    }
  }

  return result;
}

/**
 * Apply the exclusion filter to a list of URLs, removing any whose path
 * matches one or more exclusion patterns. Tracks which pattern caused
 * each exclusion for the filtering summary UI.
 *
 * @param urls - Array of URLs to filter
 * @param options - Filter configuration (custom patterns, useDefaults flag)
 * @returns Filter result with actionable URLs, excluded URLs, and per-pattern counts
 */
export function filterExcludedUrls(
  urls: string[],
  options: ExclusionFilterOptions = {}
): ExclusionFilterResult {
  const patterns = buildPatternList(options);
  const lowerPatterns = patterns.map((p) => p.toLowerCase());

  const actionableUrls: string[] = [];
  const excludedUrls: string[] = [];
  const excludedByPattern: Record<string, number> = {};

  for (const url of urls) {
    const path = extractPath(url).toLowerCase();
    let excluded = false;

    for (let i = 0; i < lowerPatterns.length; i++) {
      if (path.includes(lowerPatterns[i])) {
        excluded = true;
        // Track using the original-cased pattern for display
        const originalPattern = patterns[i];
        excludedByPattern[originalPattern] = (excludedByPattern[originalPattern] ?? 0) + 1;
        break; // First match wins for the count
      }
    }

    if (excluded) {
      excludedUrls.push(url);
    } else {
      actionableUrls.push(url);
    }
  }

  return {
    actionableUrls,
    excludedUrls,
    excludedByPattern,
    totalInput: urls.length,
    totalExcluded: excludedUrls.length,
    totalActionable: actionableUrls.length,
  };
}
