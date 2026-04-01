/**
 * Extracts geo coordinates from existing schema data and Google Maps URLs
 * from anchor elements.
 */

import { ExtractionSource, type ExtractedField } from "@forge/engine";
import { makeField } from "../confidence.js";

/**
 * HTMLRewriter handler for <a> elements — detects Google Maps links.
 */
export class GeoHandler {
  private hasMapUrl: string | null = null;

  onAElement(el: Element): void {
    if (this.hasMapUrl) return;
    const href = el.getAttribute("href");
    if (href && (href.includes("maps.google") || href.includes("goo.gl/maps") || href.includes("google.com/maps"))) {
      this.hasMapUrl = href;
    }
  }

  getResults(): Record<string, ExtractedField> {
    if (!this.hasMapUrl) return {};
    return { hasMapUrl: makeField(this.hasMapUrl, ExtractionSource.SEMANTIC_HTML) };
  }
}

/**
 * Post-processing: extract geo.latitude / geo.longitude from parsed
 * JSON-LD schema objects.
 */
export function extractGeoFromSchemas(schemas: Record<string, unknown>[]): Record<string, ExtractedField> {
  const results: Record<string, ExtractedField> = {};
  for (const schema of schemas) {
    const geo = schema.geo as Record<string, unknown> | undefined;
    if (geo && typeof geo === "object") {
      const lat = geo.latitude ?? geo.lat;
      const lng = geo.longitude ?? geo.lng ?? geo.long;
      if (lat != null) results.geoLatitude = makeField(String(lat), ExtractionSource.EXISTING_SCHEMA);
      if (lng != null) results.geoLongitude = makeField(String(lng), ExtractionSource.EXISTING_SCHEMA);
    }
  }
  return results;
}
