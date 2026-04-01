/**
 * Person (Attorney) JSON-LD template for attorney profile pages.
 * Returns an array of two entities: ProfilePage and Person.
 */

import type { ExtractedFields } from "../../types/extraction.js";
import type { ClassifiedURL } from "../../types/classification.js";
import { getField, stripNulls, parseSocialLinks } from "../field-access.js";
import { formatPhoneE164 } from "../../utils/phone-format.js";

export function buildPersonAttorneySchema(
  fields: ExtractedFields,
  classified: ClassifiedURL,
  firmName: string | null,
  siteUrl: string,
  subtype?: string,
  metaDescription?: string | null,
): Record<string, unknown>[] | null {
  const name = getField(fields.attorneyName);
  if (!name) return null;

  const jobTitle = getField(fields.attorneyTitle);
  const phone = getField(fields.phone);
  const description = metaDescription ?? classified.metaDescription ?? undefined;
  const sameAs = parseSocialLinks(fields);

  let image = getField(fields.attorneyImageUrl);

  // Convert relative image URLs to absolute
  if (image && !image.startsWith("http")) {
    try {
      image = new URL(image, siteUrl).href;
    } catch {
      // Leave as-is if URL construction fails
    }
  }

  // Build ProfilePage entity
  const profilePage = stripNulls({
    "@type": "ProfilePage",
    "@id": `${classified.url}#profile`,
    url: classified.url,
    name: classified.pageTitle ?? name,
    description: description ?? undefined,
    inLanguage: "en-US",
    primaryImageOfPage: image ? { "@id": `${classified.url}#person-image` } : undefined,
    mainEntity: { "@id": `${classified.url}#person` },
  });

  // Build Person entity
  const worksFor = firmName
    ? { "@type": subtype || "LegalService", "@id": `${siteUrl}#organization`, name: firmName }
    : undefined;

  const contactPoint = phone
    ? {
        "@type": "ContactPoint",
        telephone: formatPhoneE164(phone),
        contactType: "Customer support",
      }
    : undefined;

  const person = stripNulls({
    "@type": "Person",
    "@id": `${classified.url}#person`,
    name,
    jobTitle: jobTitle ?? undefined,
    description: description ?? undefined,
    url: classified.url,
    image: image ?? undefined,
    sameAs: sameAs ?? undefined,
    contactPoint,
    worksFor,
  });

  return [profilePage, person];
}
