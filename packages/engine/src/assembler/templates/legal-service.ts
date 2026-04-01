/**
 * LegalService JSON-LD template for practice area pages.
 */

import type { ExtractedFields } from "../../types/extraction.js";
import type { ClassifiedURL } from "../../types/classification.js";
import { getField, stripNulls, buildAddress } from "../field-access.js";
import { formatPhoneE164 } from "../../utils/phone-format.js";
import { parseCityFromSlug, extractPath } from "../../utils/url-utils.js";

export function buildLegalServiceSchema(
  fields: ExtractedFields,
  classified: ClassifiedURL,
  providerName: string | null,
  siteUrl: string,
  subtype?: string,
  homepageFields?: ExtractedFields | null,
): Record<string, unknown> | null {
  const name = getField(fields.serviceName);
  if (!name) return null;

  const description = getField(fields.serviceDescription);

  // Build expanded provider from homepage fields if available
  let provider: Record<string, unknown> | undefined;
  if (providerName) {
    const providerType = subtype || "LegalService";
    const providerObj: Record<string, unknown> = {
      "@type": providerType,
      "@id": `${siteUrl}#organization`,
      name: providerName,
      url: siteUrl,
    };

    if (homepageFields) {
      const phone = getField(homepageFields.phone);
      const address = buildAddress(homepageFields);
      const imageUrl = getField(homepageFields.imageUrl);
      const logoUrl = getField(homepageFields.logoUrl);

      if (phone) providerObj.telephone = formatPhoneE164(phone);
      if (address) providerObj.address = address;
      if (imageUrl) providerObj.image = imageUrl;
      if (logoUrl) providerObj.logo = logoUrl;
    }

    provider = stripNulls(providerObj);
  }

  // Build areaServed from URL slug
  let areaServed: Record<string, unknown> | undefined;
  const path = extractPath(classified.url);
  const segments = path.split("/").filter(Boolean);
  const lastSegment = segments[segments.length - 1];
  if (lastSegment) {
    const city = parseCityFromSlug(lastSegment);
    if (city) {
      areaServed = { "@type": "City", name: city };
    }
  }

  return stripNulls({
    "@type": "LegalService",
    "@id": `${classified.url}#service`,
    name,
    description: description ?? undefined,
    url: classified.url,
    provider,
    areaServed,
    subjectOf: { "@id": `${classified.url}#webpage` },
  });
}
