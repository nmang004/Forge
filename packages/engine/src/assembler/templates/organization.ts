/**
 * Organization JSON-LD template. Generated for the homepage only (one per site).
 */

import type { ExtractedFields } from "../../types/extraction.js";
import { getField, stripNulls, buildAddress, parseSocialLinks } from "../field-access.js";
import { formatPhoneE164 } from "../../utils/phone-format.js";

export function buildOrganizationSchema(
  fields: ExtractedFields,
  siteUrl: string,
  metaDescription?: string | null,
): Record<string, unknown> | null {
  const name = getField(fields.businessName);
  if (!name) return null;

  const phone = getField(fields.phone);
  const address = buildAddress(fields);
  const sameAs = parseSocialLinks(fields);
  const logoUrl = getField(fields.logoUrl);
  const imageUrl = getField(fields.imageUrl);

  return stripNulls({
    "@type": "Organization",
    "@id": `${siteUrl}#organization`,
    name,
    description: metaDescription ?? undefined,
    url: siteUrl,
    logo: logoUrl,
    image: imageUrl,
    telephone: formatPhoneE164(phone),
    address,
    sameAs: sameAs ?? undefined,
    contactPoint: phone
      ? {
          "@type": "ContactPoint",
          telephone: formatPhoneE164(phone),
          contactType: "Customer support",
        }
      : undefined,
    mainEntityOfPage: { "@type": "WebPage", "@id": `${siteUrl}#webpage` },
  });
}
