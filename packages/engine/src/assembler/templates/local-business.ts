/**
 * LocalBusiness (or subtype) JSON-LD template.
 * Used for homepage (HQ), service area parent pages, and location pages.
 * NOT generated for service area child pages (parent-wins rule).
 */

import type { ExtractedFields } from "../../types/extraction.js";
import type { ClassifiedURL } from "../../types/classification.js";
import { PageType } from "../../types/classification.js";
import { getField, stripNulls, buildAddress, parseSocialLinks } from "../field-access.js";
import { parseCityFromSlug, extractPath } from "../../utils/url-utils.js";
import { formatPhoneE164 } from "../../utils/phone-format.js";
import { parseOpeningHours } from "../../utils/hours-parser.js";

export function buildLocalBusinessSchema(
  fields: ExtractedFields,
  classified: ClassifiedURL,
  subtype: string,
  siteUrl: string,
  metaDescription?: string | null,
): Record<string, unknown> | null {
  const name = getField(fields.businessName);
  if (!name) return null;

  const phone = getField(fields.phone);
  const address = buildAddress(fields);
  const hours = getField(fields.hours);
  const sameAs = parseSocialLinks(fields);
  const imageUrl = getField(fields.imageUrl);
  const logoUrl = getField(fields.logoUrl);
  const hasMapUrl = getField(fields.hasMapUrl);
  const latitude = getField(fields.geoLatitude);
  const longitude = getField(fields.geoLongitude);

  // Determine @id based on whether this is the homepage or not
  const isHomepage = classified.pageType === PageType.HOMEPAGE;
  const id = isHomepage ? `${siteUrl}#organization` : `${classified.url}#office`;

  // Build geo object if coordinates available
  const geo =
    latitude && longitude
      ? {
          "@type": "GeoCoordinates",
          latitude,
          longitude,
        }
      : undefined;

  // Parse structured hours; fall back to raw string
  const parsedHours = parseOpeningHours(hours);

  // Build areaServed for service area and location pages (not homepage)
  let areaServed: Record<string, unknown> | undefined;
  if (!isHomepage) {
    const city = getField(fields.city);
    const state = getField(fields.state);

    if (city) {
      const placeName = state ? `${city}, ${state}` : city;
      areaServed = { "@type": "City", name: placeName };
    } else {
      // Fallback: parse city from URL slug
      const path = extractPath(classified.url);
      const segments = path.split("/").filter(Boolean);
      const lastSegment = segments[segments.length - 1];
      if (lastSegment) {
        const cityFromSlug = parseCityFromSlug(lastSegment);
        if (cityFromSlug) {
          const placeName = state ? `${cityFromSlug}, ${state}` : cityFromSlug;
          areaServed = { "@type": "City", name: placeName };
        }
      }
    }
  }

  // Determine the page URL for mainEntityOfPage
  const pageUrl = isHomepage ? siteUrl : classified.url;

  return stripNulls({
    "@type": subtype,
    "@id": id,
    name,
    description: metaDescription ?? classified.metaDescription ?? undefined,
    url: classified.url,
    image: imageUrl,
    logo: logoUrl,
    telephone: formatPhoneE164(phone),
    address,
    geo,
    hasMap: hasMapUrl,
    openingHoursSpecification: parsedHours ?? undefined,
    openingHours: parsedHours ? undefined : (hours ?? undefined),
    areaServed,
    sameAs: sameAs ?? undefined,
    mainEntityOfPage: { "@id": `${pageUrl}#webpage` },
  });
}
