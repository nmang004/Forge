/**
 * BreadcrumbList JSON-LD template.
 * Applied to all pages with detected breadcrumb navigation.
 */

import type { ExtractedFields } from "../../types/extraction.js";
import { getField } from "../field-access.js";

interface BreadcrumbItem {
  name: string;
  url?: string;
}

export function buildBreadcrumbListSchema(
  fields: ExtractedFields,
  pageUrl: string
): Record<string, unknown> | null {
  const raw = getField(fields.breadcrumbs);
  if (!raw) return null;

  let items: BreadcrumbItem[];
  try {
    items = JSON.parse(raw);
  } catch {
    return null;
  }

  if (!Array.isArray(items) || items.length === 0) return null;

  // Ensure all item URLs are absolute
  const siteOrigin = (() => {
    try {
      const u = new URL(pageUrl);
      return u.origin;
    } catch {
      return "";
    }
  })();

  const itemListElement = items.map((item, i) => {
    const isLast = i === items.length - 1;
    const listItem: Record<string, unknown> = {
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
    };

    // Last item should NOT have an "item" URL (it's the current page)
    if (!isLast && item.url) {
      let absoluteUrl = item.url;
      if (!absoluteUrl.startsWith("http")) {
        absoluteUrl = siteOrigin + (absoluteUrl.startsWith("/") ? "" : "/") + absoluteUrl;
      }
      listItem.item = absoluteUrl;
    }

    return listItem;
  });

  return {
    "@type": "BreadcrumbList",
    itemListElement,
  };
}
