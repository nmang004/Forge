/**
 * Discovery pipeline combining sitemap parsing and URL exclusion filtering.
 * This is what the orchestrator invokes during the discovery phase (phase 1).
 */

import type { Vertical } from "./types/classification.js";
import type { FilteringSummary } from "./types/job.js";
import {
  parseSitemap,
  type SitemapParseOptions,
  type SitemapParseResult,
  type SitemapFetcher,
} from "./utils/sitemap-parser.js";
import {
  filterExcludedUrls,
  type ExclusionFilterOptions,
  type ExclusionFilterResult,
} from "./classifier/exclusion-filter.js";
import {
  classifyAllUrls,
  type ClassificationResult,
} from "./classifier/index.js";

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export interface DiscoveryResult {
  /** Raw sitemap parse output */
  sitemapResult: SitemapParseResult;
  /** Detailed exclusion filter output */
  filterResult: ExclusionFilterResult;
  /** Summary shaped for JobMeta.filteringSummary */
  filteringSummary: FilteringSummary;
  /** Final list of actionable URLs ready for classification */
  actionableUrls: string[];
}

// ---------------------------------------------------------------------------
// Pipeline
// ---------------------------------------------------------------------------

/**
 * Run the full discovery pipeline: parse the sitemap, then apply the
 * exclusion filter. Returns combined results with a FilteringSummary
 * that matches the JobMeta interface shape.
 *
 * @param sitemapOptions - Sitemap URL/domain and fetch settings
 * @param exclusionOptions - Exclusion patterns and defaults toggle
 * @param fetcher - Injected HTTP fetcher function
 * @returns Combined discovery result with actionable URLs and metadata
 */
export async function discoverAndFilter(
  sitemapOptions: SitemapParseOptions,
  exclusionOptions: ExclusionFilterOptions,
  fetcher: SitemapFetcher
): Promise<DiscoveryResult> {
  // Step 1: Parse the sitemap
  const sitemapResult = await parseSitemap(sitemapOptions, fetcher);

  // Step 2: Apply exclusion filter to discovered URLs
  const filterResult = filterExcludedUrls(sitemapResult.urls, exclusionOptions);

  // Step 3: Build the FilteringSummary for JobMeta
  const filteringSummary: FilteringSummary = {
    totalFound: sitemapResult.urls.length,
    excludedByPattern: filterResult.excludedByPattern,
    actionable: filterResult.totalActionable,
  };

  return {
    sitemapResult,
    filterResult,
    filteringSummary,
    actionableUrls: filterResult.actionableUrls,
  };
}

// ---------------------------------------------------------------------------
// Full pipeline: discovery + classification
// ---------------------------------------------------------------------------

export interface FullDiscoveryResult {
  /** Discovery phase output (sitemap parse + filtering) */
  discovery: DiscoveryResult;
  /** Classification phase output (if vertical was provided) */
  classification?: ClassificationResult;
}

/**
 * Run discovery + optional classification in one call.
 * If a vertical is provided, classification runs automatically
 * after filtering on the actionable URL set.
 *
 * @param sitemapOptions - Sitemap URL/domain and fetch settings
 * @param exclusionOptions - Exclusion patterns and defaults toggle
 * @param fetcher - Injected HTTP fetcher function
 * @param vertical - If provided, runs classification after discovery
 * @returns Combined discovery and classification results
 */
export async function discoverClassifyPipeline(
  sitemapOptions: SitemapParseOptions,
  exclusionOptions: ExclusionFilterOptions,
  fetcher: SitemapFetcher,
  vertical?: Vertical
): Promise<FullDiscoveryResult> {
  const discovery = await discoverAndFilter(sitemapOptions, exclusionOptions, fetcher);

  let classification: ClassificationResult | undefined;
  if (vertical) {
    classification = classifyAllUrls({
      vertical,
      urls: discovery.actionableUrls,
    });
  }

  return { discovery, classification };
}
