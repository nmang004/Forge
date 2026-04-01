/**
 * Legal vertical assembly rules.
 * Maps page types to the schema templates that should be generated.
 */

import { PageType, type ClassifiedURL } from "../../types/classification.js";
import type { ExtractedFields } from "../../types/extraction.js";
import type { GeneratedSchema } from "../../types/assembly.js";
import { validateSchema } from "../../validator/index.js";
import { getField } from "../field-access.js";
import { buildOrganizationSchema } from "../templates/organization.js";
import { buildLocalBusinessSchema } from "../templates/local-business.js";
import { buildLegalServiceSchema } from "../templates/legal-service.js";
import { buildPersonAttorneySchema } from "../templates/person-attorney.js";
import { buildBreadcrumbListSchema } from "../templates/breadcrumb-list.js";
import { buildWebPageSchema } from "../templates/web-page.js";
import { buildWebSiteSchema } from "../templates/web-site.js";
import { buildContactPageSchema } from "../templates/contact-page.js";
import { buildAboutPageSchema } from "../templates/about-page.js";
import { buildBlogPostingSchema } from "../templates/blog-posting.js";
import { buildVideoObjectSchema } from "../templates/video-object.js";

/**
 * Assemble schema for a legal vertical page.
 */
export function assembleLegalPage(
  classified: ClassifiedURL,
  fields: ExtractedFields,
  homepageFields: ExtractedFields | null,
  subtype: string,
  siteUrl: string
): GeneratedSchema[] {
  const schemas: GeneratedSchema[] = [];
  const firmName = homepageFields ? getField(homepageFields.businessName) : null;

  switch (classified.pageType) {
    case PageType.HOMEPAGE: {
      const org = buildOrganizationSchema(fields, siteUrl, classified.metaDescription ?? null);
      if (org) schemas.push(makeSchema("Organization", org));
      const lb = buildLocalBusinessSchema(fields, classified, "LegalService", siteUrl, classified.metaDescription ?? null);
      if (lb) schemas.push(makeSchema("LegalService", lb));
      const ws = buildWebSiteSchema(siteUrl, firmName);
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
      const bc = buildBreadcrumbListSchema(fields, classified.url);
      if (bc) schemas.push(makeSchema("BreadcrumbList", bc));
      const wp = buildWebPageSchema(classified.url, siteUrl, classified.pageTitle ?? null, classified.metaDescription ?? null, null);
      if (wp) schemas.push(makeSchema("WebPage", wp));
      break;
    }
    case PageType.PRACTICE_AREA: {
      const ls = buildLegalServiceSchema(fields, classified, firmName, siteUrl, subtype, homepageFields);
      if (ls) schemas.push(makeSchema("LegalService", ls));
      const bc = buildBreadcrumbListSchema(fields, classified.url);
      if (bc) schemas.push(makeSchema("BreadcrumbList", bc));
      const wp = buildWebPageSchema(classified.url, siteUrl, classified.pageTitle ?? null, classified.metaDescription ?? null, `${classified.url}#service`);
      if (wp) schemas.push(makeSchema("WebPage", wp));
      break;
    }
    case PageType.ATTORNEY_PROFILE: {
      const entities = buildPersonAttorneySchema(fields, classified, firmName, siteUrl);
      if (entities) {
        for (const entity of entities) {
          const type = (entity["@type"] as string) || "Person";
          schemas.push(makeSchema(type, entity));
        }
      }
      const bc = buildBreadcrumbListSchema(fields, classified.url);
      if (bc) schemas.push(makeSchema("BreadcrumbList", bc));
      const wp = buildWebPageSchema(classified.url, siteUrl, classified.pageTitle ?? null, classified.metaDescription ?? null, `${classified.url}#profile`);
      if (wp) schemas.push(makeSchema("WebPage", wp));
      break;
    }
    case PageType.CONTACT_PAGE: {
      const cp = buildContactPageSchema(classified.url, firmName, classified.metaDescription ?? null, homepageFields ? getField(homepageFields.phone) : null);
      if (cp) schemas.push(makeSchema("ContactPage", cp));
      const wp = buildWebPageSchema(classified.url, siteUrl, classified.pageTitle ?? null, classified.metaDescription ?? null, `${classified.url}#contact`);
      if (wp) schemas.push(makeSchema("WebPage", wp));
      break;
    }
    case PageType.ABOUT_PAGE: {
      const ap = buildAboutPageSchema(classified.url, siteUrl, firmName, classified.metaDescription ?? null, subtype, getField(fields.imageUrl));
      if (ap) schemas.push(makeSchema("AboutPage", ap));
      const wp = buildWebPageSchema(classified.url, siteUrl, classified.pageTitle ?? null, classified.metaDescription ?? null, `${classified.url}#about`);
      if (wp) schemas.push(makeSchema("WebPage", wp));
      break;
    }
    case PageType.BLOG_POST: {
      const bp = buildBlogPostingSchema(classified.url, siteUrl, fields, firmName, subtype);
      if (bp) schemas.push(makeSchema("BlogPosting", bp));
      const wp = buildWebPageSchema(classified.url, siteUrl, classified.pageTitle ?? null, classified.metaDescription ?? null, `${classified.url}#article`);
      if (wp) schemas.push(makeSchema("WebPage", wp));
      break;
    }
    case PageType.VIDEO_PAGE: {
      const vo = buildVideoObjectSchema(classified.url, siteUrl, fields, firmName, subtype);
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
