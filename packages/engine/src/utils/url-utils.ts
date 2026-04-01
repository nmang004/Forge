/**
 * URL normalization, path extraction, and slug parsing utilities.
 * Used by the sitemap parser, classifier, and parent-wins logic.
 */

const TRACKING_PARAMS = new Set([
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "fbclid",
  "gclid",
  "gad_source",
  "msclkid",
  "ref",
]);

/**
 * Normalize a URL for deduplication and consistent comparison.
 * - Ensures https:// scheme
 * - Lowercases the hostname
 * - Removes URL fragments (#...)
 * - Removes common tracking parameters (utm_*, fbclid, gclid, etc.)
 * - Removes trailing slash (except for root "/")
 * - Decodes unnecessary percent-encoding
 *
 * @param url - The URL string to normalize
 * @returns The normalized URL string
 */
export function normalizeUrl(url: string): string {
  let input = url.trim();

  // Ensure scheme is present
  if (!input.startsWith("http://") && !input.startsWith("https://")) {
    input = `https://${input}`;
  }

  // Force https
  input = input.replace(/^http:\/\//, "https://");

  let parsed: URL;
  try {
    parsed = new URL(input);
  } catch {
    return input;
  }

  // Lowercase hostname
  parsed.hostname = parsed.hostname.toLowerCase();

  // Remove fragment
  parsed.hash = "";

  // Remove tracking parameters
  const params = new URLSearchParams(parsed.search);
  for (const key of [...params.keys()]) {
    if (TRACKING_PARAMS.has(key.toLowerCase())) {
      params.delete(key);
    }
  }
  parsed.search = params.toString() ? `?${params.toString()}` : "";

  let result = parsed.toString();

  // Decode unnecessary percent-encoding for readability
  result = decodeURI(result);

  // Remove trailing slash unless it's the root path.
  // Re-parse the decoded result to check the actual pathname,
  // avoiding a mismatch when percent-encoded characters decode to "/".
  if (result.endsWith("/")) {
    try {
      const decodedParsed = new URL(result);
      if (decodedParsed.pathname !== "/") {
        result = result.slice(0, -1);
      }
    } catch {
      // If re-parse fails, leave as-is
    }
  }

  return result;
}

/**
 * Extract the path from a URL, without query string or fragment.
 * Returns "/" for root URLs.
 *
 * @param url - The URL string to extract the path from
 * @returns The clean path string
 */
export function extractPath(url: string): string {
  let input = url.trim();
  if (!input.startsWith("http://") && !input.startsWith("https://")) {
    input = `https://${input}`;
  }

  try {
    const parsed = new URL(input);
    let path = decodeURI(parsed.pathname);

    // Remove trailing slash unless root
    if (path.length > 1 && path.endsWith("/")) {
      path = path.slice(0, -1);
    }

    return path;
  } catch {
    return "/";
  }
}

/**
 * Parse a city name from a URL slug segment.
 * Converts hyphen-separated slug words to title-cased city name.
 *
 * @param slug - The slug segment (e.g., "new-york-city", "phoenix", "fort-worth-tx")
 * @returns Title-cased city name (e.g., "New York City", "Phoenix", "Fort Worth Tx")
 *
 * @example
 * parseCityFromSlug("phoenix") // "Phoenix"
 * parseCityFromSlug("new-york-city") // "New York City"
 * parseCityFromSlug("fort-worth-tx") // "Fort Worth Tx"
 */
export function parseCityFromSlug(slug: string): string {
  // Strip leading/trailing slashes
  const clean = slug.replace(/^\/+|\/+$/g, "");

  // Take the last segment if there are slashes
  const segment = clean.includes("/") ? clean.split("/").pop()! : clean;

  return segment
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

/**
 * Determine if childUrl is a direct or nested child of parentUrl in path hierarchy.
 * Both URLs should be normalized before comparison.
 *
 * @param parentUrl - The potential parent URL
 * @param childUrl - The potential child URL
 * @returns true if childUrl is under parentUrl in the path hierarchy
 *
 * @example
 * isChildUrl("https://example.com/service-areas/phoenix", "https://example.com/service-areas/phoenix/pest-control") // true
 * isChildUrl("https://example.com/", "https://example.com/services/plumbing") // true
 * isChildUrl("https://example.com/services", "https://example.com/locations/phoenix") // false
 */
export function isChildUrl(parentUrl: string, childUrl: string): boolean {
  // URLs on different hosts are never in a parent-child relationship
  const parentDomain = extractDomain(parentUrl);
  const childDomain = extractDomain(childUrl);
  if (parentDomain !== childDomain) {
    return false;
  }

  const parentPath = extractPath(parentUrl);
  const childPath = extractPath(childUrl);

  if (parentPath === childPath) {
    return false;
  }

  // Root is parent of everything (on same domain)
  if (parentPath === "/") {
    return true;
  }

  // Child path must start with parent path followed by "/"
  return childPath.startsWith(parentPath + "/");
}

/**
 * Extract the bare domain from a URL or domain string.
 * Strips scheme, www prefix, path, and port.
 *
 * @param input - Full URL or bare domain string
 * @returns The bare domain (e.g., "example.com")
 *
 * @example
 * extractDomain("https://www.example.com/page") // "example.com"
 * extractDomain("example.com") // "example.com"
 * extractDomain("www.example.com") // "example.com"
 */
export function extractDomain(input: string): string {
  let url = input.trim();

  // Add scheme if missing so URL constructor can parse it
  if (!url.startsWith("http://") && !url.startsWith("https://")) {
    url = `https://${url}`;
  }

  try {
    const parsed = new URL(url);
    let hostname = parsed.hostname.toLowerCase();

    // Remove www. prefix
    if (hostname.startsWith("www.")) {
      hostname = hostname.slice(4);
    }

    return hostname;
  } catch {
    // Fallback: strip common prefixes manually
    let result = input.trim().toLowerCase();
    result = result.replace(/^https?:\/\//, "");
    result = result.replace(/^www\./, "");
    result = result.split("/")[0];
    result = result.split(":")[0];
    return result;
  }
}

/**
 * Parse a slug from the last path segment of a URL.
 * @deprecated Use parseCityFromSlug for city-specific parsing
 *
 * @param url - The URL to extract the slug from
 * @returns The last path segment
 */
export function parseSlug(url: string): string {
  const path = extractPath(url);
  const segments = path.split("/").filter(Boolean);
  return segments[segments.length - 1] || "";
}
