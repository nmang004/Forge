/**
 * Confidence-gated field access helpers for schema templates.
 * Only returns field values with confidence >= threshold (default 0.5).
 */

import type { ExtractedField, ExtractedFields } from "../types/extraction.js";

const MIN_CONFIDENCE = 0.5;

/**
 * Get a field value if it meets the confidence threshold.
 * Returns null if the value is null or confidence is below threshold.
 */
export function getField(field: ExtractedField): string | null {
  if (!field.value || field.confidence < MIN_CONFIDENCE) return null;
  return field.value;
}

/**
 * Remove all null/undefined values from a JSON-LD object.
 * Produces clean output with no null fields.
 */
export function stripNulls(obj: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value === null || value === undefined) continue;
    if (Array.isArray(value)) {
      const cleaned = value
        .filter((el) => el !== null && el !== undefined)
        .map((el) =>
          el && typeof el === "object" && !Array.isArray(el)
            ? stripNulls(el as Record<string, unknown>)
            : el
        );
      if (cleaned.length > 0) {
        result[key] = cleaned;
      }
    } else if (typeof value === "object") {
      const nested = stripNulls(value as Record<string, unknown>);
      if (Object.keys(nested).length > 0) {
        result[key] = nested;
      }
    } else {
      result[key] = value;
    }
  }
  return result;
}

/**
 * Build a PostalAddress object from extracted fields.
 * Returns null if neither street address nor city is available.
 */
export function buildAddress(fields: ExtractedFields): Record<string, unknown> | null {
  const street = getField(fields.streetAddress);
  const city = getField(fields.city);
  const state = getField(fields.state);
  const zip = getField(fields.zip);

  if (!street && !city) return null;

  return stripNulls({
    "@type": "PostalAddress",
    streetAddress: street,
    addressLocality: city,
    addressRegion: state,
    postalCode: zip,
    addressCountry: "US",
  });
}

/**
 * Parse social links from the extracted socialLinks field.
 * Returns null if no links available.
 */
export function parseSocialLinks(fields: ExtractedFields): string[] | null {
  const raw = getField(fields.socialLinks);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}
