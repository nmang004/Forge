import type { ClassifiedURL, Vertical } from "./classification.js";
import type { ExtractionResult } from "./extraction.js";
import type { ValidationResult } from "./validation.js";
import type { PageType } from "./classification.js";

export interface AssemblyInput {
  classified: ClassifiedURL;
  extraction: ExtractionResult;
  verticalConfig: VerticalConfig;
}

export interface VerticalConfig {
  vertical: Vertical;
  businessSubtype?: string;
}

export interface GeneratedSchema {
  schemaType: string;
  jsonLd: Record<string, unknown>;
  validation: ValidationResult;
}

export interface AssemblyOutput {
  url: string;
  pageType: PageType;
  schemas: GeneratedSchema[];
  existingSchema: Record<string, unknown>[];
  hasConflict: boolean;
}
