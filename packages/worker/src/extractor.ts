/**
 * Main extraction orchestrator. Coordinates HTMLRewriter handlers for
 * a single page or batch of pages, merges results by confidence priority.
 */

import {
  type ClassifiedURL,
  PageType,
  type ExtractionResult,
  type ExtractedFields,
  type ExtractedField,
  ExtractionErrorCode,
} from "@forge/engine";
import { emptyFields, mergeFields } from "./confidence.js";
import { ExistingSchemaHandler } from "./handlers/existing-schema.js";
import { BusinessInfoHandler } from "./handlers/business-info.js";
import { ServiceInfoHandler } from "./handlers/service-info.js";
import { AttorneyInfoHandler } from "./handlers/attorney-info.js";
import { BreadcrumbHandler } from "./handlers/breadcrumb.js";
import { SocialLinksHandler } from "./handlers/social-links.js";
import { MetaTagHandler } from "./handlers/meta-tags.js";
import { LogoHandler } from "./handlers/logo.js";
import { GeoHandler, extractGeoFromSchemas } from "./handlers/geo.js";
import { BlogContentHandler } from "./handlers/blog-content.js";
import { VideoHandler } from "./handlers/video.js";

// Page types that skip extraction entirely
const SKIP_TYPES = new Set([PageType.UTILITY, PageType.UNCLASSIFIED]);

/**
 * Extract structured data from a single page using HTMLRewriter.
 *
 * @param classified - The classified URL with page type info
 * @param fetchTimeoutMs - Timeout for the HTTP fetch in milliseconds
 * @returns ExtractionResult with extracted fields or error info
 */
export async function extractPage(
  classified: ClassifiedURL,
  fetchTimeoutMs: number
): Promise<ExtractionResult> {
  const now = new Date().toISOString();

  // Skip utility and unclassified pages
  if (SKIP_TYPES.has(classified.pageType)) {
    return {
      url: classified.url,
      success: true,
      fields: emptyFields(),
      existingSchema: [],
      extractedAt: now,
    };
  }

  // Fetch the page
  let response: Response;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), fetchTimeoutMs);
    try {
      response = await fetch(classified.url, {
        signal: controller.signal,
        headers: { "User-Agent": "Forge/1.0 (Schema Generator)" },
        redirect: "follow",
      });
    } finally {
      clearTimeout(timeout);
    }
  } catch (err) {
    const isTimeout = err instanceof DOMException && err.name === "AbortError";
    return {
      url: classified.url,
      success: false,
      errorCode: isTimeout ? ExtractionErrorCode.TIMEOUT : ExtractionErrorCode.NETWORK_ERROR,
      errorMessage: err instanceof Error ? err.message : "Fetch failed",
      fields: emptyFields(),
      existingSchema: [],
      extractedAt: now,
    };
  }

  if (!response.ok) {
    return {
      url: classified.url,
      success: false,
      errorCode: response.status === 403 ? ExtractionErrorCode.BLOCKED : response.status === 404 ? ExtractionErrorCode.NOT_FOUND : ExtractionErrorCode.NETWORK_ERROR,
      errorMessage: `HTTP ${response.status}`,
      fields: emptyFields(),
      existingSchema: [],
      extractedAt: now,
    };
  }

  // Set up handlers based on page type
  const schemaHandler = new ExistingSchemaHandler();
  const breadcrumbHandler = new BreadcrumbHandler();
  const socialHandler = new SocialLinksHandler();
  const businessHandler = new BusinessInfoHandler();
  const serviceHandler = new ServiceInfoHandler();
  const attorneyHandler = new AttorneyInfoHandler();
  const metaTagHandler = new MetaTagHandler();
  const logoHandler = new LogoHandler();
  const geoHandler = new GeoHandler();
  const blogContentHandler = new BlogContentHandler();
  const videoHandler = new VideoHandler();

  const needsBusiness = [
    PageType.HOMEPAGE, PageType.SERVICE_AREA_PARENT, PageType.SERVICE_AREA_CHILD,
    PageType.LOCATION_PAGE, PageType.SERVICE_LINE, PageType.ATTORNEY_PROFILE,
    PageType.PRACTICE_AREA, PageType.CONTACT_PAGE, PageType.ABOUT_PAGE,
  ].includes(classified.pageType);

  const needsService = [
    PageType.SERVICE_LINE, PageType.PRACTICE_AREA,
  ].includes(classified.pageType);

  const needsAttorney = classified.pageType === PageType.ATTORNEY_PROFILE;
  const needsBlog = classified.pageType === PageType.BLOG_POST;
  const needsVideo = classified.pageType === PageType.VIDEO_PAGE;

  // Build the HTMLRewriter chain
  let rewriter = new HTMLRewriter()
    // Existing schema (always)
    .on('script[type="application/ld+json"]', {
      element: (el) => schemaHandler.onElement(el),
      text: (text) => schemaHandler.onText(text),
    })
    // Social links (always)
    .on("a[href]", {
      element: (el) => socialHandler.onAElement(el),
    })
    // Breadcrumbs (always)
    .on("nav", {
      element: (el) => {
        breadcrumbHandler.onNavElement(el);
        el.onEndTag(() => breadcrumbHandler.finalizeBreadcrumb());
      },
    })
    .on('[class*="breadcrumb"]', {
      element: (el) => {
        breadcrumbHandler.onBreadcrumbElement(el);
        el.onEndTag(() => breadcrumbHandler.finalizeBreadcrumb());
      },
    })
    .on("li", {
      element: (el) => {
        breadcrumbHandler.onLiElement(el);
        el.onEndTag(() => breadcrumbHandler.finalizeLi());
      },
      text: (text) => breadcrumbHandler.onText(text),
    })
    .on("li a", {
      element: (el) => breadcrumbHandler.onAElement(el),
    })
    // Meta tags (always)
    .on("meta", {
      element: (el) => metaTagHandler.onElement(el),
    })
    // Logo detection (always)
    .on("link[rel]", {
      element: (el) => logoHandler.onLinkElement(el),
    })
    .on("img", {
      element: (el) => logoHandler.onImgElement(el),
    })
    // Geo: Maps URL detection (always)
    .on("a[href]", {
      element: (el) => geoHandler.onAElement(el),
    });

  if (needsBlog) {
    rewriter = rewriter
      .on("article", {
        element: (el) => {
          blogContentHandler.onArticleElement(el);
          el.onEndTag(() => blogContentHandler.finalizeArticle());
        },
        text: (text) => blogContentHandler.onArticleText(text),
      })
      .on('[class*="post-content"], [class*="entry-content"], [class*="blog-content"]', {
        element: (el) => {
          blogContentHandler.onArticleElement(el);
          el.onEndTag(() => blogContentHandler.finalizeArticle());
        },
        text: (text) => blogContentHandler.onArticleText(text),
      })
      .on("h1", {
        element: (el) => {
          blogContentHandler.onH1Element(el);
          el.onEndTag(() => blogContentHandler.finalizeH1());
        },
        text: (text) => blogContentHandler.onH1Text(text),
      });
  }

  if (needsVideo) {
    rewriter = rewriter
      .on("video", {
        element: (el) => videoHandler.onVideoElement(el),
      })
      .on("source", {
        element: (el) => videoHandler.onSourceElement(el),
      })
      .on("iframe", {
        element: (el) => videoHandler.onIframeElement(el),
      })
      .on("h1", {
        element: (el) => {
          videoHandler.onH1Element(el);
          el.onEndTag(() => videoHandler.finalizeH1());
        },
        text: (text) => videoHandler.onH1Text(text),
      });
  }

  if (needsBusiness) {
    rewriter = rewriter
      .on("h1", {
        element: (el) => {
          businessHandler.onH1Element(el);
          el.onEndTag(() => businessHandler.finalizeH1());
        },
        text: (text) => businessHandler.onH1Text(text),
      })
      .on('meta[property="og:site_name"]', {
        element: (el) => businessHandler.onOgSiteName(el),
      })
      .on("address", {
        element: (el) => {
          businessHandler.onAddressElement(el);
          el.onEndTag(() => businessHandler.finalizeAddress());
        },
        text: (text) => businessHandler.onAddressText(text),
      })
      .on('a[href^="tel:"]', {
        element: (el) => businessHandler.onTelLink(el),
      })
      .on("footer", {
        element: (el) => {
          businessHandler.onFooterElement(el);
          el.onEndTag(() => businessHandler.finalizeFooter());
        },
        text: (text) => businessHandler.onFooterText(text),
      })
      .on('[class*="hours"], [class*="schedule"]', {
        element: (el) => {
          businessHandler.onHoursElement(el);
          el.onEndTag(() => businessHandler.finalizeHours());
        },
        text: (text) => businessHandler.onHoursText(text),
      });
  }

  if (needsService) {
    rewriter = rewriter
      .on("h1", {
        element: (el) => {
          serviceHandler.onH1Element(el);
          el.onEndTag(() => serviceHandler.finalizeH1());
        },
        text: (text) => serviceHandler.onH1Text(text),
      })
      .on('meta[name="description"]', {
        element: (el) => serviceHandler.onMetaDescription(el),
      })
      .on("p", {
        element: (el) => {
          serviceHandler.onPElement(el);
          el.onEndTag(() => serviceHandler.finalizeP());
        },
        text: (text) => serviceHandler.onPText(text),
      });
  }

  if (needsAttorney) {
    rewriter = rewriter
      .on("h1", {
        element: (el) => {
          attorneyHandler.onH1Element(el);
          el.onEndTag(() => attorneyHandler.finalizeH1());
        },
        text: (text) => attorneyHandler.onH1Text(text),
      })
      .on('[class*="title"], [class*="designation"], [class*="role"], [class*="position"]', {
        element: (el) => {
          attorneyHandler.onTitleElement(el);
          el.onEndTag(() => attorneyHandler.finalizeTitle());
        },
        text: (text) => attorneyHandler.onTitleText(text),
      })
      .on('img[class*="profile"], img[class*="headshot"], img[class*="attorney"], img[class*="photo"]', {
        element: (el) => attorneyHandler.onProfileImage(el),
      })
      .on('meta[property="og:image"]', {
        element: (el) => attorneyHandler.onOgImage(el),
      });
  }

  // Stream the response through HTMLRewriter
  try {
    const transformed = rewriter.transform(response);
    await transformed.text();
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[extractor] HTMLRewriter failed for ${classified.url}:`, message);
    return {
      url: classified.url,
      success: false,
      errorCode: ExtractionErrorCode.PARSE_ERROR,
      errorMessage: "HTMLRewriter processing failed",
      fields: emptyFields(),
      existingSchema: schemaHandler.getSchemas(),
      extractedAt: now,
    };
  }

  // Merge results: existing schema first (highest confidence), then DOM handlers
  const base = emptyFields() as Record<string, ExtractedField> & ExtractedFields;
  const schemaFields = schemaHandler.getFieldsFromSchemas();
  const businessFields = needsBusiness ? businessHandler.getResults() : {};
  const serviceFields = needsService ? serviceHandler.getResults() : {};
  const attorneyFields = needsAttorney ? attorneyHandler.getResults() : {};
  const metaTagFields = metaTagHandler.getResults();
  const logoFields = logoHandler.getResults();
  const geoFields = geoHandler.getResults();
  const geoSchemaFields = extractGeoFromSchemas(schemaHandler.getSchemas());
  const blogFields = needsBlog ? blogContentHandler.getResults() : {};
  const videoFields = needsVideo ? videoHandler.getResults() : {};

  // Apply schema fields (0.95 confidence — highest priority)
  for (const [key, field] of Object.entries(schemaFields)) {
    if (key in base) {
      base[key] = mergeFields(base[key], field);
    }
  }

  // Apply geo fields from existing schemas (0.95 confidence)
  for (const [key, field] of Object.entries(geoSchemaFields)) {
    if (key in base) {
      base[key] = mergeFields(base[key], field);
    }
  }

  // Apply DOM handler fields (lower confidence — only wins if schema didn't have it)
  for (const fields of [businessFields, serviceFields, attorneyFields, metaTagFields, logoFields, geoFields, blogFields, videoFields]) {
    for (const [key, field] of Object.entries(fields)) {
      if (key in base) {
        base[key] = mergeFields(base[key], field);
      }
    }
  }

  // Breadcrumbs and social links
  base["breadcrumbs"] = breadcrumbHandler.getResult();
  const socialResult = socialHandler.getResult();
  base["socialLinks"] = mergeFields(base["socialLinks"], socialResult);

  return {
    url: classified.url,
    success: true,
    fields: base as ExtractedFields,
    existingSchema: schemaHandler.getSchemas(),
    extractedAt: now,
  };
}

/**
 * Extract a batch of pages with concurrency control.
 *
 * @param urls - Classified URLs to extract
 * @param options - Concurrency and timeout settings
 * @returns Array of ExtractionResult for all URLs
 */
export async function extractBatch(
  urls: ClassifiedURL[],
  options: { maxConcurrent: number; fetchTimeoutMs: number }
): Promise<ExtractionResult[]> {
  const results: ExtractionResult[] = [];
  const executing = new Set<Promise<void>>();

  for (const classified of urls) {
    const p = extractPage(classified, options.fetchTimeoutMs)
      .catch((err): ExtractionResult => {
        console.error(`[extractor] Unhandled error extracting ${classified.url}:`, err);
        return {
          url: classified.url,
          success: false,
          errorCode: ExtractionErrorCode.PARSE_ERROR,
          errorMessage: err instanceof Error ? err.message : String(err),
          fields: emptyFields(),
          existingSchema: [],
          extractedAt: new Date().toISOString(),
        };
      })
      .then((result) => {
        results.push(result);
      })
      .finally(() => {
        executing.delete(p);
      });
    executing.add(p);

    if (executing.size >= options.maxConcurrent) {
      await Promise.race(executing);
    }
  }

  await Promise.all(executing);
  return results;
}
