import type { ExtractedFields } from "../../types/extraction.js";
import { getField, stripNulls } from "../field-access.js";

export function buildVideoObjectSchema(
  pageUrl: string,
  siteUrl: string,
  fields: ExtractedFields,
  businessName: string | null,
  subtype: string,
): Record<string, unknown> | null {
  const name = getField(fields.videoName);
  if (!name) return null;  // name is required

  const description = getField(fields.serviceDescription);
  const thumbnailUrl = getField(fields.videoThumbnail);
  const uploadDate = getField(fields.videoUploadDate);
  const contentUrl = getField(fields.videoContentUrl);

  return stripNulls({
    "@type": "VideoObject",
    "@id": `${pageUrl}#video`,
    name,
    description: description ?? undefined,
    thumbnailUrl: thumbnailUrl ?? undefined,
    uploadDate: uploadDate ?? undefined,
    contentUrl: contentUrl ?? undefined,
    publisher: businessName ? {
      "@type": subtype,
      "@id": `${siteUrl}#organization`,
      name: businessName,
    } : undefined,
    mainEntityOfPage: {
      "@type": "WebPage",
      url: pageUrl,
    },
  });
}
