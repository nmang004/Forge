import { stripNulls } from "../field-access.js";

export function buildWebSiteSchema(
  siteUrl: string,
  businessName: string | null,
): Record<string, unknown> | null {
  return stripNulls({
    "@type": "WebSite",
    "@id": `${siteUrl}#website`,
    url: siteUrl,
    name: businessName ?? undefined,
  });
}
