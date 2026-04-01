/**
 * Confidence score assignment based on extraction source.
 * Matches architecture spec Section 4.4.
 */

import {
  ExtractionSource,
  type ExtractedField,
  type ExtractedFields,
} from "@forge/engine";

/** Confidence scores by extraction source. */
export const CONFIDENCE_SCORES: Record<ExtractionSource, number> = {
  [ExtractionSource.EXISTING_SCHEMA]: 0.95,
  [ExtractionSource.SEMANTIC_HTML]: 0.85,
  [ExtractionSource.CSS_SELECTOR]: 0.70,
  [ExtractionSource.TEXT_PATTERN]: 0.55,
  [ExtractionSource.LLM_ENRICHED]: 0.50,
};

/**
 * Create an ExtractedField with the appropriate confidence score.
 * @param value - The extracted string value, or null if not found
 * @param source - The extraction source that determined this value
 */
export function makeField(
  value: string | null,
  source: ExtractionSource
): ExtractedField {
  return {
    value,
    confidence: value ? CONFIDENCE_SCORES[source] : 0,
    source,
  };
}

/**
 * Merge two ExtractedField values, keeping the higher-confidence one.
 * If both have values, the higher confidence wins.
 * If only one has a value, that one wins regardless of confidence.
 */
export function mergeFields(
  existing: ExtractedField,
  candidate: ExtractedField
): ExtractedField {
  // If existing has no value, candidate wins
  if (!existing.value) return candidate;
  // If candidate has no value, existing wins
  if (!candidate.value) return existing;
  // Both have values — higher confidence wins
  return candidate.confidence > existing.confidence ? candidate : existing;
}

/**
 * Create an empty ExtractedField (null value, 0 confidence).
 */
export function emptyField(): ExtractedField {
  return {
    value: null,
    confidence: 0,
    source: ExtractionSource.TEXT_PATTERN,
  };
}

/**
 * Create a full empty ExtractedFields object with all fields set to empty.
 */
export function emptyFields(): ExtractedFields {
  return {
    businessName: emptyField(),
    streetAddress: emptyField(),
    city: emptyField(),
    state: emptyField(),
    zip: emptyField(),
    phone: emptyField(),
    hours: emptyField(),
    serviceDescription: emptyField(),
    serviceName: emptyField(),
    attorneyName: emptyField(),
    attorneyTitle: emptyField(),
    attorneyImageUrl: emptyField(),
    breadcrumbs: emptyField(),
    socialLinks: emptyField(),
    logoUrl: emptyField(),
    imageUrl: emptyField(),
    geoLatitude: emptyField(),
    geoLongitude: emptyField(),
    hasMapUrl: emptyField(),
    datePublished: emptyField(),
    dateModified: emptyField(),
    articleBody: emptyField(),
    articleAuthor: emptyField(),
    articleTitle: emptyField(),
    videoName: emptyField(),
    videoThumbnail: emptyField(),
    videoContentUrl: emptyField(),
    videoUploadDate: emptyField(),
  };
}
