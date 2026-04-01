import { stripNulls } from "../field-access.js";

export function buildWebPageSchema(
  pageUrl: string,
  siteUrl: string,
  pageTitle: string | null,
  metaDescription: string | null,
  primaryEntityId: string | null,
): Record<string, unknown> | null {
  return stripNulls({
    "@type": "WebPage",
    "@id": `${pageUrl}#webpage`,
    url: pageUrl,
    name: pageTitle ?? undefined,
    description: metaDescription ?? undefined,
    inLanguage: "en-US",
    isPartOf: {
      "@type": "WebSite",
      "@id": `${siteUrl}#website`,
    },
    mainEntity: primaryEntityId ? { "@id": primaryEntityId } : undefined,
  });
}
