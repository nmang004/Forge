/**
 * Public API for the URL classification engine.
 * Combines pattern matching, URL tree building, and summary statistics.
 */

import { type ClassifiedURL, PageType, Vertical } from "../types/classification.js";
import { classifyUrls, type ClassifyUrlOptions } from "./pattern-matcher.js";
import { buildUrlTree } from "./url-tree.js";

// ---------------------------------------------------------------------------
// Re-exports
// ---------------------------------------------------------------------------

export {
  getPatternsForVertical,
  getHomeServicesPatterns,
  getLegalPatterns,
  getSharedPatterns,
  type ClassificationPattern,
} from "./regex-patterns.js";

export {
  classifyUrl,
  classifyUrls,
  type ClassifyUrlOptions,
} from "./pattern-matcher.js";

export { buildUrlTree, applyParentWins, isHubPage } from "./url-tree.js";

export {
  filterExcludedUrls,
  DEFAULT_EXCLUSION_PATTERNS,
  type ExclusionFilterOptions,
  type ExclusionFilterResult,
} from "./exclusion-filter.js";

export {
  classifyByKeyword,
  getServiceKeywords,
} from "./service-keywords.js";

export {
  isCity,
  isState,
  isGeographic,
  hasStateSuffix,
} from "./geo-detector.js";

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export interface ClassificationOptions {
  /** Detected or user-specified vertical */
  vertical: Vertical;
  /** Filtered, actionable URLs from discovery */
  urls: string[];
}

export interface ClassificationSummary {
  total: number;
  byType: Record<string, number>;
  highConfidence: number;
  mediumConfidence: number;
  lowConfidence: number;
  unclassified: number;
}

export interface ClassificationResult {
  classifications: ClassifiedURL[];
  summary: ClassificationSummary;
  vertical: Vertical;
}

// ---------------------------------------------------------------------------
// Pipeline
// ---------------------------------------------------------------------------

/**
 * Classify all URLs and build the parent-wins tree.
 * Primary entry point for the classification phase.
 *
 * 1. Classifies each URL using regex patterns for the given vertical
 * 2. Builds the URL tree and applies parent-wins inheritance
 * 3. Computes summary statistics
 *
 * @param options - Classification options with vertical and URL list
 * @returns Classification results with per-URL data and aggregate summary
 */
export function classifyAllUrls(options: ClassificationOptions): ClassificationResult {
  const classifyOptions: ClassifyUrlOptions = {
    vertical: options.vertical,
  };

  // Step 1: Pattern matching
  let classifications = classifyUrls(options.urls, classifyOptions);

  // Step 2: URL tree / parent-wins (mutates inheritsFrom in place, returns same array)
  classifications = buildUrlTree(classifications);

  // Step 3: Summary
  const summary = computeSummary(classifications);

  return {
    classifications,
    summary,
    vertical: options.vertical,
  };
}

// ---------------------------------------------------------------------------
// Summary computation
// ---------------------------------------------------------------------------

function computeSummary(classifications: ClassifiedURL[]): ClassificationSummary {
  const byType: Record<string, number> = {};
  let highConfidence = 0;
  let mediumConfidence = 0;
  let lowConfidence = 0;
  let unclassified = 0;

  for (const c of classifications) {
    byType[c.pageType] = (byType[c.pageType] ?? 0) + 1;

    if (c.pageType === PageType.UNCLASSIFIED) {
      unclassified++;
    } else if (c.confidence >= 0.8) {
      highConfidence++;
    } else if (c.confidence >= 0.5) {
      mediumConfidence++;
    } else {
      lowConfidence++;
    }
  }

  return {
    total: classifications.length,
    byType,
    highConfidence,
    mediumConfidence,
    lowConfidence,
    unclassified,
  };
}
