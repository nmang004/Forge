import { stripNulls } from "../field-access.js";

export function buildAboutPageSchema(
  pageUrl: string,
  siteUrl: string,
  businessName: string | null,
  metaDescription: string | null,
  subtype: string,
  imageUrl: string | null,
): Record<string, unknown> | null {
  return stripNulls({
    "@type": "AboutPage",
    "@id": `${pageUrl}#about`,
    url: pageUrl,
    name: businessName ? `About ${businessName}` : undefined,
    description: metaDescription ?? undefined,
    inLanguage: "en-US",
    about: businessName ? {
      "@type": subtype,
      "@id": `${siteUrl}#organization`,
      name: businessName,
    } : undefined,
    primaryImageOfPage: imageUrl ? {
      "@type": "ImageObject",
      contentUrl: imageUrl,
      caption: businessName ?? undefined,
    } : undefined,
  });
}
