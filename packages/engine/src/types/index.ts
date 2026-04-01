export {
  PageType,
  ClassificationMethod,
  Vertical,
  type ClassifiedURL,
} from "./classification.js";

export {
  ExtractionSource,
  ExtractionErrorCode,
  type ExtractedField,
  type ExtractedFields,
  type ExtractionResult,
} from "./extraction.js";

export {
  type AssemblyInput,
  type VerticalConfig,
  type GeneratedSchema,
  type AssemblyOutput,
} from "./assembly.js";

export {
  type JobPhase,
  type JobProgress,
  type FilteringSummary,
  type JobMeta,
} from "./job.js";

export {
  Severity,
  type ValidationRule,
  type ValidationIssue,
  type ValidationResult,
} from "./validation.js";
