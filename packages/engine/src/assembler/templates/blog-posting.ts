import type { ExtractedFields } from "../../types/extraction.js";
import { getField, stripNulls } from "../field-access.js";

export function buildBlogPostingSchema(
  pageUrl: string,
  siteUrl: string,
  fields: ExtractedFields,
  businessName: string | null,
  subtype: string,
): Record<string, unknown> | null {
  const headline = getField(fields.articleTitle);
  if (!headline) return null;  // headline is required

  const imageUrl = getField(fields.imageUrl);
  const datePublished = getField(fields.datePublished);
  const dateModified = getField(fields.dateModified);
  const description = getField(fields.serviceDescription);  // meta desc fallback
  const articleBody = getField(fields.articleBody);
  const author = getField(fields.articleAuthor);

  return stripNulls({
    "@type": "BlogPosting",
    "@id": `${pageUrl}#article`,
    headline,
    image: imageUrl ?? undefined,
    url: pageUrl,
    datePublished: datePublished ?? undefined,
    dateModified: dateModified ?? undefined,
    description: description ?? undefined,
    articleBody: articleBody ?? undefined,
    author: author ? {
      "@type": "Person",
      name: author,
    } : undefined,
    publisher: businessName ? {
      "@type": subtype,
      "@id": `${siteUrl}#organization`,
      name: businessName,
    } : undefined,
  });
}
