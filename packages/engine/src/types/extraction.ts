export interface ExtractedField {
  value: string | null;
  confidence: number;
  source: ExtractionSource;
}

export enum ExtractionSource {
  EXISTING_SCHEMA = "existing_schema",
  SEMANTIC_HTML = "semantic_html",
  CSS_SELECTOR = "css_selector",
  TEXT_PATTERN = "text_pattern",
  LLM_ENRICHED = "llm_enriched",
}

export interface ExtractedFields {
  businessName: ExtractedField;
  streetAddress: ExtractedField;
  city: ExtractedField;
  state: ExtractedField;
  zip: ExtractedField;
  phone: ExtractedField;
  hours: ExtractedField;
  serviceDescription: ExtractedField;
  serviceName: ExtractedField;
  attorneyName: ExtractedField;
  attorneyTitle: ExtractedField;
  attorneyImageUrl: ExtractedField;
  breadcrumbs: ExtractedField;
  socialLinks: ExtractedField;

  // Enrichment fields (from meta tags, existing schema, DOM)
  logoUrl: ExtractedField;
  imageUrl: ExtractedField;
  geoLatitude: ExtractedField;
  geoLongitude: ExtractedField;
  hasMapUrl: ExtractedField;
  datePublished: ExtractedField;
  dateModified: ExtractedField;

  // Blog-specific fields
  articleBody: ExtractedField;
  articleAuthor: ExtractedField;
  articleTitle: ExtractedField;

  // Video-specific fields
  videoName: ExtractedField;
  videoThumbnail: ExtractedField;
  videoContentUrl: ExtractedField;
  videoUploadDate: ExtractedField;
}

export enum ExtractionErrorCode {
  TIMEOUT = "timeout",
  BLOCKED = "blocked",
  NOT_FOUND = "not_found",
  PARSE_ERROR = "parse_error",
  NETWORK_ERROR = "network_error",
}

export interface ExtractionResult {
  url: string;
  success: boolean;
  errorMessage?: string;
  errorCode?: ExtractionErrorCode;
  fields: ExtractedFields;
  existingSchema: Record<string, unknown>[];
  extractedAt: string;
}
