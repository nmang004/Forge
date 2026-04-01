/**
 * Home services vertical assembly rules.
 * Maps page types to the schema templates that should be generated.
 */

import { PageType, type ClassifiedURL } from "../../types/classification.js";
import type { ExtractedFields } from "../../types/extraction.js";
import type { GeneratedSchema } from "../../types/assembly.js";
import { validateSchema } from "../../validator/index.js";
import { getField } from "../field-access.js";
import { buildOrganizationSchema } from "../templates/organization.js";
import { buildLocalBusinessSchema } from "../templates/local-business.js";
import { buildServiceSchema } from "../templates/service.js";
import { buildBreadcrumbListSchema } from "../templates/breadcrumb-list.js";
import { buildWebPageSchema } from "../templates/web-page.js";
import { buildWebSiteSchema } from "../templates/web-site.js";
import { buildContactPageSchema } from "../templates/contact-page.js";
import { buildAboutPageSchema } from "../templates/about-page.js";
import { buildBlogPostingSchema } from "../templates/blog-posting.js";
import { buildVideoObjectSchema } from "../templates/video-object.js";

/**
 * Assemble schema for a home services page.
 *
 * @param classified - The classified URL
 * @param fields - Extracted fields for this page
 * @param homepageFields - Homepage extracted fields (for provider name)
 * @param subtype - Detected LocalBusiness subtype
 * @param siteUrl - Normalized site root URL
 */
export function assembleHomeServicesPage(
  classified: ClassifiedURL,
  fields: ExtractedFields,
  homepageFields: ExtractedFields | null,
  subtype: string,
  siteUrl: string
): GeneratedSchema[] {
  const schemas: GeneratedSchema[] = [];
  const providerName = homepageFields ? getField(homepageFields.businessName) : null;

  switch (classified.pageType) {
    case PageType.HOMEPAGE: {
      const org = buildOrganizationSchema(fields, siteUrl, classified.metaDescription ?? null);
      if (org) schemas.push(makeSchema("Organization", org));
      const lb = buildLocalBusinessSchema(fields, classified, subtype, siteUrl, classified.metaDescription ?? null);
      if (lb) schemas.push(makeSchema(subtype, lb));
      const ws = buildWebSiteSchema(siteUrl, providerName);
      if (ws) schemas.push(makeSchema("WebSite", ws));
      const wp = buildWebPageSchema(classified.url, siteUrl, classified.pageTitle ?? null, classified.metaDescription ?? null, `${siteUrl}#organization`);
      if (wp) schemas.push(makeSchema("WebPage", wp));
      break;
    }
    case PageType.SERVICE_AREA_PARENT:
    case PageType.LOCATION_PAGE: {
      const lb = buildLocalBusinessSchema(fields, classified, subtype, siteUrl);
      if (lb) schemas.push(makeSchema(subtype, lb));
      const bc = buildBreadcrumbListSchema(fields, classified.url);
      if (bc) schemas.push(makeSchema("BreadcrumbList", bc));
      const wp = buildWebPageSchema(classified.url, siteUrl, classified.pageTitle ?? null, classified.metaDescription ?? null, `${classified.url}#office`);
      if (wp) schemas.push(makeSchema("WebPage", wp));
      break;
    }
    case PageType.SERVICE_AREA_CHILD: {
      // Parent-wins: only BreadcrumbList (no LocalBusiness)
      const bc = buildBreadcrumbListSchema(fields, classified.url);
      if (bc) schemas.push(makeSchema("BreadcrumbList", bc));
      const wp = buildWebPageSchema(classified.url, siteUrl, classified.pageTitle ?? null, classified.metaDescription ?? null, null);
      if (wp) schemas.push(makeSchema("WebPage", wp));
      break;
    }
    case PageType.SERVICE_LINE: {
      const svc = buildServiceSchema(fields, classified, providerName, siteUrl, subtype, homepageFields);
      if (svc) schemas.push(makeSchema("Service", svc));
      const bc = buildBreadcrumbListSchema(fields, classified.url);
      if (bc) schemas.push(makeSchema("BreadcrumbList", bc));
      const wp = buildWebPageSchema(classified.url, siteUrl, classified.pageTitle ?? null, classified.metaDescription ?? null, `${classified.url}#service`);
      if (wp) schemas.push(makeSchema("WebPage", wp));
      break;
    }
    case PageType.CONTACT_PAGE: {
      const cp = buildContactPageSchema(classified.url, providerName, classified.metaDescription ?? null, homepageFields ? getField(homepageFields.phone) : null);
      if (cp) schemas.push(makeSchema("ContactPage", cp));
      const wp = buildWebPageSchema(classified.url, siteUrl, classified.pageTitle ?? null, classified.metaDescription ?? null, `${classified.url}#contact`);
      if (wp) schemas.push(makeSchema("WebPage", wp));
      break;
    }
    case PageType.ABOUT_PAGE: {
      const ap = buildAboutPageSchema(classified.url, siteUrl, providerName, classified.metaDescription ?? null, subtype, getField(fields.imageUrl));
      if (ap) schemas.push(makeSchema("AboutPage", ap));
      const wp = buildWebPageSchema(classified.url, siteUrl, classified.pageTitle ?? null, classified.metaDescription ?? null, `${classified.url}#about`);
      if (wp) schemas.push(makeSchema("WebPage", wp));
      break;
    }
    case PageType.BLOG_POST: {
      const bp = buildBlogPostingSchema(classified.url, siteUrl, fields, providerName, subtype);
      if (bp) schemas.push(makeSchema("BlogPosting", bp));
      const wp = buildWebPageSchema(classified.url, siteUrl, classified.pageTitle ?? null, classified.metaDescription ?? null, `${classified.url}#article`);
      if (wp) schemas.push(makeSchema("WebPage", wp));
      break;
    }
    case PageType.VIDEO_PAGE: {
      const vo = buildVideoObjectSchema(classified.url, siteUrl, fields, providerName, subtype);
      if (vo) schemas.push(makeSchema("VideoObject", vo));
      const wp = buildWebPageSchema(classified.url, siteUrl, classified.pageTitle ?? null, classified.metaDescription ?? null, `${classified.url}#video`);
      if (wp) schemas.push(makeSchema("WebPage", wp));
      break;
    }
    default:
      break;
  }

  return schemas;
}

function makeSchema(schemaType: string, jsonLd: Record<string, unknown>): GeneratedSchema {
  return {
    schemaType,
    jsonLd,
    validation: validateSchema(jsonLd),
  };
}
