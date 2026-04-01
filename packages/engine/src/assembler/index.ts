/**
 * Schema assembly engine. Coordinates vertical rule modules, homepage data
 * extraction, subtype detection, and validation to produce AssemblyOutput
 * for every classified page.
 */

import {
  type ClassifiedURL,
  PageType,
  Vertical,
} from "../types/classification.js";
import type { ExtractionResult, ExtractedFields } from "../types/extraction.js";
import type {
  AssemblyOutput,
  GeneratedSchema,
} from "../types/assembly.js";
import { normalizeUrl } from "../utils/url-utils.js";
import { detectBusinessSubtype } from "./subtype-lookup.js";
import { assembleHomeServicesPage } from "./rules/home-services.js";
import { assembleLegalPage } from "./rules/legal.js";
import { getField } from "./field-access.js";

// Re-exports
export { applyParentWinsRule } from "./parent-wins.js";
export { detectBusinessSubtype, lookupBusinessSubtype } from "./subtype-lookup.js";
export { assembleHomeServicesPage } from "./rules/home-services.js";
export { assembleLegalPage } from "./rules/legal.js";
export { buildOrganizationSchema } from "./templates/organization.js";
export { buildLocalBusinessSchema } from "./templates/local-business.js";
export { buildServiceSchema } from "./templates/service.js";
export { buildLegalServiceSchema } from "./templates/legal-service.js";
export { buildPersonAttorneySchema } from "./templates/person-attorney.js";
export { buildBreadcrumbListSchema } from "./templates/breadcrumb-list.js";
export { buildWebPageSchema } from "./templates/web-page.js";
export { buildWebSiteSchema } from "./templates/web-site.js";
export { buildContactPageSchema } from "./templates/contact-page.js";
export { buildAboutPageSchema } from "./templates/about-page.js";
export { buildBlogPostingSchema } from "./templates/blog-posting.js";
export { buildVideoObjectSchema } from "./templates/video-object.js";

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export interface AssemblyOptions {
  classifications: ClassifiedURL[];
  extractions: ExtractionResult[];
  vertical: Vertical;
  siteUrl: string;
}

// ---------------------------------------------------------------------------
// Main assembler
// ---------------------------------------------------------------------------

/**
 * Assemble schema for all classified pages.
 *
 * 1. Finds the homepage ExtractionResult for provider name and subtype detection
 * 2. Detects business subtype from homepage data
 * 3. For each classified page, applies the vertical's rule module
 * 4. Detects existing schema conflicts
 * 5. Returns the complete array of AssemblyOutput objects
 *
 * @param options - Classifications, extractions, vertical, and site URL
 * @returns Array of AssemblyOutput for all classified pages
 */
export function assembleAllPages(options: AssemblyOptions): AssemblyOutput[] {
  const { classifications, extractions, vertical, siteUrl } = options;

  // Build URL -> ExtractionResult lookup map
  const extractionMap = new Map<string, ExtractionResult>();
  for (const extraction of extractions) {
    extractionMap.set(normalizeUrl(extraction.url), extraction);
  }

  // Find homepage extraction for provider name and subtype
  const homepage = classifications.find((c) => c.pageType === PageType.HOMEPAGE);
  const homepageExtraction = homepage
    ? extractionMap.get(normalizeUrl(homepage.url))
    : undefined;
  const homepageFields = homepageExtraction?.success
    ? homepageExtraction.fields
    : null;

  // Detect business subtype
  const businessName = homepageFields ? getField(homepageFields.businessName) : null;
  const metaDesc = homepageFields ? getField(homepageFields.serviceDescription) : null;
  const subtype = detectBusinessSubtype(businessName, metaDesc, vertical);

  // Assemble each page
  const results: AssemblyOutput[] = [];

  for (const classified of classifications) {
    const normalizedUrl = normalizeUrl(classified.url);
    const extraction = extractionMap.get(normalizedUrl);

    // No extraction data or extraction failed
    if (!extraction || !extraction.success) {
      results.push({
        url: classified.url,
        pageType: classified.pageType,
        schemas: [],
        existingSchema: extraction?.existingSchema ?? [],
        hasConflict: false,
      });
      continue;
    }

    // Skip types that don't get schema
    if (
      classified.pageType === PageType.UTILITY ||
      classified.pageType === PageType.UNCLASSIFIED
    ) {
      results.push({
        url: classified.url,
        pageType: classified.pageType,
        schemas: [],
        existingSchema: extraction.existingSchema,
        hasConflict: false,
      });
      continue;
    }

    // Apply vertical rule module
    let schemas: GeneratedSchema[];
    if (vertical === Vertical.LEGAL) {
      schemas = assembleLegalPage(
        classified,
        extraction.fields,
        homepageFields,
        subtype,
        siteUrl
      );
    } else {
      schemas = assembleHomeServicesPage(
        classified,
        extraction.fields,
        homepageFields,
        subtype,
        siteUrl
      );
    }

    // Detect existing schema conflicts
    const generatedTypes = new Set(schemas.map((s) => s.schemaType));
    const existingTypes = new Set(
      extraction.existingSchema
        .map((s) => String(s["@type"] || ""))
        .filter(Boolean)
    );
    const hasConflict = [...generatedTypes].some((t) => existingTypes.has(t));

    results.push({
      url: classified.url,
      pageType: classified.pageType,
      schemas,
      existingSchema: extraction.existingSchema,
      hasConflict,
    });
  }

  return results;
}
