/**
 * XML sitemap parser with sitemap index support, fallback discovery,
 * and dependency-injected fetching for zero runtime dependencies.
 *
 * Handles real-world complexity of agency-managed client sites:
 * - Bare domain auto-discovery (/sitemap.xml, /sitemap_index.xml, robots.txt)
 * - Sitemap index recursive parsing with parallel child fetching
 * - URL deduplication via normalization
 * - Graceful degradation on partial failures
 */

import { normalizeUrl } from "./url-utils.js";

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export interface SitemapParseOptions {
  /** Domain ("example.com") or full sitemap URL */
  url: string;
  /** Per-request timeout in ms. Default: 10000 */
  timeoutMs?: number;
  /** Maximum URLs to collect before stopping. Default: 20000 */
  maxUrls?: number;
  /** User-Agent header value. Default: "Forge/1.0 (Schema Generator)" */
  userAgent?: string;
}

export interface SitemapParseResult {
  /** All discovered URLs after normalization and deduplication */
  urls: string[];
  /** The resolved sitemap URL that was parsed */
  sitemapUrl: string;
  /** Count of child sitemaps found in a sitemap index */
  childSitemapsFound: number;
  /** Count of child sitemaps that failed to fetch/parse */
  childSitemapsFailed: number;
  /** Non-fatal errors encountered during parsing */
  errors: SitemapError[];
  /** Total parse duration in milliseconds */
  parseTimeMs: number;
}

export interface SitemapError {
  /** The sitemap URL that caused the error */
  url: string;
  /** Error classification */
  code: "not_found" | "network_error" | "too_large";
  /** Human-readable error description */
  message: string;
}

/**
 * Fetcher function signature injected by the caller.
 * Keeps the engine package free of HTTP dependencies.
 */
export type SitemapFetcher = (
  url: string,
  timeoutMs: number
) => Promise<{ status: number; text: string; ok: boolean }>;

// ---------------------------------------------------------------------------
// Internal XML helpers (lightweight, no external deps)
// ---------------------------------------------------------------------------

/**
 * Extract text content from all occurrences of a given XML tag.
 * Handles both self-closing and standard tags.
 */
function extractTagValues(xml: string, tagName: string): string[] {
  const results: string[] = [];
  const regex = new RegExp(
    `<${tagName}[^>]*>\\s*([^<]+?)\\s*</${tagName}>`,
    "gi"
  );
  let match: RegExpExecArray | null;
  while ((match = regex.exec(xml)) !== null) {
    const value = match[1].trim();
    if (value) {
      results.push(value);
    }
  }
  return results;
}

/**
 * Determine whether the XML document is a sitemap index.
 * A sitemap index contains `<sitemapindex>` as its root element.
 */
export function isSitemapIndex(xml: string): boolean {
  return /<sitemapindex[\s>]/i.test(xml);
}

/**
 * Extract child sitemap URLs from a sitemap index document.
 * Looks for `<sitemap><loc>...</loc></sitemap>` entries.
 */
function extractChildSitemapUrls(xml: string): string[] {
  const urls: string[] = [];
  const sitemapBlockRegex = /<sitemap[\s>][\s\S]*?<\/sitemap>/gi;
  let block: RegExpExecArray | null;
  while ((block = sitemapBlockRegex.exec(xml)) !== null) {
    const locs = extractTagValues(block[0], "loc");
    if (locs.length > 0) {
      urls.push(locs[0]);
    }
  }
  return urls;
}

/**
 * Extract page URLs from a standard urlset sitemap document.
 * Looks for `<url><loc>...</loc></url>` entries.
 */
function extractUrlsetUrls(xml: string): string[] {
  const urls: string[] = [];
  const urlBlockRegex = /<url[\s>][\s\S]*?<\/url>/gi;
  let block: RegExpExecArray | null;
  while ((block = urlBlockRegex.exec(xml)) !== null) {
    const locs = extractTagValues(block[0], "loc");
    if (locs.length > 0) {
      urls.push(locs[0]);
    }
  }
  return urls;
}

/**
 * Parse Sitemap: directives from a robots.txt body.
 * Returns an array of sitemap URLs found.
 */
function parseSitemapDirectives(robotsTxt: string): string[] {
  const urls: string[] = [];
  const lines = robotsTxt.split(/\r?\n/);
  for (const line of lines) {
    const match = /^\s*Sitemap:\s*(.+)/i.exec(line);
    if (match) {
      urls.push(match[1].trim());
    }
  }
  return urls;
}

// ---------------------------------------------------------------------------
// Concurrency helper
// ---------------------------------------------------------------------------

/**
 * Process items with bounded concurrency.
 * Returns results in the same order as items.
 */
async function mapConcurrent<T, R>(
  items: T[],
  concurrency: number,
  fn: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < items.length) {
      const index = nextIndex++;
      results[index] = await fn(items[index]);
    }
  }

  const workers = Array.from(
    { length: Math.min(concurrency, items.length) },
    () => worker()
  );
  await Promise.all(workers);
  return results;
}

// ---------------------------------------------------------------------------
// Main parser
// ---------------------------------------------------------------------------

const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_MAX_URLS = 20_000;
const CHILD_SITEMAP_CONCURRENCY = 5;

/**
 * Parse a sitemap from a URL or domain, handling sitemap index files,
 * fallback URL discovery, and robots.txt Sitemap: directives.
 *
 * The `fetcher` parameter is injected to keep this module free of
 * HTTP dependencies — callers provide a fetch wrapper.
 *
 * @param options - Parse configuration including URL/domain and limits
 * @param fetcher - Async function that fetches a URL and returns status, text, ok
 * @returns Parsed result with discovered URLs, errors, and metadata
 */
export async function parseSitemap(
  options: SitemapParseOptions,
  fetcher: SitemapFetcher
): Promise<SitemapParseResult> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxUrls = options.maxUrls ?? DEFAULT_MAX_URLS;
  const startTime = Date.now();

  const errors: SitemapError[] = [];
  const collectedUrls = new Set<string>();
  let sitemapUrl = "";
  let childSitemapsFound = 0;
  let childSitemapsFailed = 0;
  let ceilingReached = false;

  // ---- Resolve the sitemap URL ----
  const resolvedUrl = await resolveSitemapUrl(options.url, timeoutMs, fetcher, errors);
  if (!resolvedUrl) {
    return {
      urls: [],
      sitemapUrl: "",
      childSitemapsFound: 0,
      childSitemapsFailed: 0,
      errors,
      parseTimeMs: Date.now() - startTime,
    };
  }

  sitemapUrl = resolvedUrl.url;
  const xml = resolvedUrl.body;

  // ---- Parse the sitemap content ----
  if (isSitemapIndex(xml)) {
    const childUrls = extractChildSitemapUrls(xml);
    childSitemapsFound = childUrls.length;

    const childResults = await mapConcurrent(
      childUrls,
      CHILD_SITEMAP_CONCURRENCY,
      async (childUrl) => {
        try {
          const resp = await fetcher(childUrl, timeoutMs);
          if (!resp.ok) {
            return {
              urls: [] as string[],
              error: {
                url: childUrl,
                code: (resp.status === 404 ? "not_found" : "network_error") as SitemapError["code"],
                message: `Child sitemap returned HTTP ${resp.status}`,
              },
            };
          }
          const urls = extractUrlsetUrls(resp.text);
          return { urls, error: null as SitemapError | null };
        } catch (err) {
          return {
            urls: [] as string[],
            error: {
              url: childUrl,
              code: "network_error" as SitemapError["code"],
              message: err instanceof Error ? err.message : "Failed to fetch child sitemap",
            },
          };
        }
      }
    );

    for (const result of childResults) {
      if (ceilingReached) break;

      if (result.error) {
        childSitemapsFailed++;
        errors.push(result.error);
      }
      for (const url of result.urls) {
        if (collectedUrls.size >= maxUrls) {
          ceilingReached = true;
          errors.push({
            url: sitemapUrl,
            code: "too_large",
            message: `URL ceiling of ${maxUrls} reached, stopped collecting additional URLs`,
          });
          break;
        }
        const normalized = normalizeUrl(url);
        collectedUrls.add(normalized);
      }
    }
  } else {
    // Standard urlset
    const urls = extractUrlsetUrls(xml);
    for (const url of urls) {
      if (collectedUrls.size >= maxUrls) {
        errors.push({
          url: sitemapUrl,
          code: "too_large",
          message: `URL ceiling of ${maxUrls} reached, stopped collecting additional URLs`,
        });
        break;
      }
      const normalized = normalizeUrl(url);
      collectedUrls.add(normalized);
    }
  }

  return {
    urls: [...collectedUrls],
    sitemapUrl,
    childSitemapsFound,
    childSitemapsFailed,
    errors,
    parseTimeMs: Date.now() - startTime,
  };
}

// ---------------------------------------------------------------------------
// URL resolution
// ---------------------------------------------------------------------------

interface ResolvedSitemap {
  url: string;
  body: string;
}

/**
 * Resolve the actual sitemap URL from a domain or URL input.
 * Tries standard locations in order, then falls back to robots.txt.
 */
async function resolveSitemapUrl(
  input: string,
  timeoutMs: number,
  fetcher: SitemapFetcher,
  errors: SitemapError[]
): Promise<ResolvedSitemap | null> {
  const trimmed = input.trim();

  // If it's a full URL, determine if it's a sitemap URL or a website URL
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    const looksLikeSitemap = /sitemap.*\.xml/i.test(trimmed);

    if (looksLikeSitemap) {
      // Direct sitemap URL — fetch it directly
      try {
        const resp = await fetcher(trimmed, timeoutMs);
        if (resp.ok) {
          return { url: trimmed, body: resp.text };
        }
        errors.push({
          url: trimmed,
          code: resp.status === 404 ? "not_found" : "network_error",
          message: `Sitemap URL returned HTTP ${resp.status}`,
        });
      } catch (err) {
        errors.push({
          url: trimmed,
          code: "network_error",
          message: err instanceof Error ? err.message : "Failed to fetch sitemap",
        });
      }
      return null;
    }

    // Website URL (e.g., https://www.example.com/) — extract domain and auto-discover
  }

  // Extract domain from full URL or bare domain input
  let domain: string;
  try {
    if (trimmed.startsWith("http")) {
      const parsed = new URL(trimmed);
      domain = parsed.hostname.replace(/^www\./, "");
    } else {
      domain = trimmed.replace(/^www\./, "");
    }
  } catch {
    domain = trimmed.replace(/^www\./, "");
  }
  const candidates = [
    `https://${domain}/sitemap.xml`,
    `https://${domain}/sitemap_index.xml`,
    `https://www.${domain}/sitemap.xml`,
    `https://www.${domain}/sitemap_index.xml`,
  ];

  for (const candidateUrl of candidates) {
    try {
      const resp = await fetcher(candidateUrl, timeoutMs);
      if (resp.ok && resp.text.trim().length > 0) {
        // Verify it looks like XML
        if (resp.text.trim().startsWith("<")) {
          return { url: candidateUrl, body: resp.text };
        }
      }
    } catch {
      // Try next candidate
    }
  }

  // Fallback: check robots.txt for Sitemap: directives
  const robotsUrls = [
    `https://${domain}/robots.txt`,
    `https://www.${domain}/robots.txt`,
  ];

  for (const robotsUrl of robotsUrls) {
    try {
      const resp = await fetcher(robotsUrl, timeoutMs);
      if (resp.ok) {
        const sitemapUrls = parseSitemapDirectives(resp.text);
        for (const sitemapDirectiveUrl of sitemapUrls) {
          try {
            const sitemapResp = await fetcher(sitemapDirectiveUrl, timeoutMs);
            if (sitemapResp.ok && sitemapResp.text.trim().startsWith("<")) {
              return { url: sitemapDirectiveUrl, body: sitemapResp.text };
            }
          } catch {
            // Try next directive
          }
        }
      }
    } catch {
      // Try next robots.txt location
    }
  }

  errors.push({
    url: input,
    code: "not_found",
    message: `No sitemap found for "${input}". Tried standard locations and robots.txt.`,
  });
  return null;
}
