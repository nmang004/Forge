/**
 * LLM URL classification fallback using Gemini 3.1 Flash Lite.
 * Classifies URLs that the regex engine scored below 0.5 confidence.
 * Uses URL paths only (no page metadata fetch) for speed.
 * Batches 200 URLs per request for efficiency.
 */

import {
  type ClassifiedURL,
  PageType,
  ClassificationMethod,
  Vertical,
  extractPath,
} from "@forge/engine";
import { geminiRequest } from "./llm-client";

const MAX_URLS_PER_BATCH = 200;

const CLASSIFICATION_RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    classifications: {
      type: "array",
      items: {
        type: "object",
        properties: {
          index: { type: "number" },
          pageType: {
            type: "string",
            enum: [
              "homepage", "service_area_parent", "service_area_child",
              "service_line", "attorney_profile", "practice_area",
              "location_page", "utility", "unclassified",
            ],
          },
          confidence: { type: "number" },
        },
        required: ["index", "pageType", "confidence"],
      },
    },
  },
  required: ["classifications"],
};

function buildSystemPrompt(vertical: Vertical): string {
  const verticalDesc =
    vertical === Vertical.LEGAL
      ? "law firm / legal services"
      : vertical === Vertical.HOME_SERVICES
        ? "home services (pest control, HVAC, plumbing, electrical, etc.)"
        : "business";

  const legalTypes = vertical === Vertical.LEGAL
    ? `- "practice_area" - Legal practice area pages (e.g., /personal-injury/, /family-law/)
- "attorney_profile" - Individual attorney/lawyer profile pages
`
    : "";

  return `You are a URL path classifier for a ${verticalDesc} website. Classify each URL path into a page type based on the slug structure.

PAGE TYPES:
- "homepage" - Root path "/" or "/home"
- "service_area_parent" - Geographic area pages with city/state names (e.g., /phoenix/, /miami-fl/)
- "service_area_child" - Location + service combo pages (e.g., /scottsdale/pest-control/, /phoenix/termite-treatment/)
- "service_line" - Service description pages (e.g., /pest-control/, /hvac-repair/, /ant-control/)
${legalTypes}- "location_page" - Physical office/location pages (e.g., /downtown-office/)
- "utility" - Informational: about, contact, careers, privacy, terms, faq, reviews, testimonials, coupons, promotions, gallery
- "unclassified" - Only if genuinely impossible to determine

RULES:
1. City/state names in the path = likely service_area_parent or service_area_child
2. Service/pest/trade names = likely service_line${vertical === Vertical.LEGAL ? " or practice_area" : ""}
3. Two-segment paths with city + service = service_area_child
4. Be decisive. Most URLs CAN be classified from their slug alone.
5. Confidence: 0.75-0.90 for clear cases, 0.50-0.74 for reasonable guesses.

Respond with JSON. Use the "index" field (0-based) to match each classification to the input URL list.`;
}

const PAGE_TYPE_MAP: Record<string, PageType> = {
  homepage: PageType.HOMEPAGE,
  service_area_parent: PageType.SERVICE_AREA_PARENT,
  service_area_child: PageType.SERVICE_AREA_CHILD,
  service_line: PageType.SERVICE_LINE,
  attorney_profile: PageType.ATTORNEY_PROFILE,
  practice_area: PageType.PRACTICE_AREA,
  location_page: PageType.LOCATION_PAGE,
  utility: PageType.UTILITY,
  unclassified: PageType.UNCLASSIFIED,
};

/**
 * Classify ambiguous URLs using Gemini. Sends only URL paths (no metadata
 * fetch needed) in batches of 200 for speed.
 */
export async function classifyUrlsWithLLM(
  urls: string[],
  vertical: Vertical
): Promise<ClassifiedURL[]> {
  const allResults: ClassifiedURL[] = [];

  for (let i = 0; i < urls.length; i += MAX_URLS_PER_BATCH) {
    const batch = urls.slice(i, i + MAX_URLS_PER_BATCH);
    const paths = batch.map((url, idx) => `${idx}. ${extractPath(url)}`).join("\n");

    const response = await geminiRequest<{
      classifications: Array<{ index: number; pageType: string; confidence: number }>;
    }>(
      buildSystemPrompt(vertical),
      `Classify these ${batch.length} URL paths:\n\n${paths}`,
      CLASSIFICATION_RESPONSE_SCHEMA,
      "minimal"
    );

    if (response?.classifications) {
      // Build a map of index → classification
      const classMap = new Map(
        response.classifications.map((c) => [c.index, c])
      );

      for (let j = 0; j < batch.length; j++) {
        const item = classMap.get(j);
        if (item) {
          allResults.push({
            url: batch[j],
            pageType: PAGE_TYPE_MAP[item.pageType] ?? PageType.UNCLASSIFIED,
            confidence: Math.min(Math.max(item.confidence, 0), 1),
            method: ClassificationMethod.LLM,
          });
        } else {
          allResults.push({
            url: batch[j],
            pageType: PageType.UNCLASSIFIED,
            confidence: 0,
            method: ClassificationMethod.LLM,
          });
        }
      }
    } else {
      // LLM failed — mark all as unclassified
      for (const url of batch) {
        allResults.push({
          url,
          pageType: PageType.UNCLASSIFIED,
          confidence: 0,
          method: ClassificationMethod.LLM,
        });
      }
    }
  }

  return allResults;
}
