export enum Severity {
  ERROR = "error",
  WARNING = "warning",
  INFO = "info",
}

export interface ValidationRule {
  id: string;
  schemaType: string;
  property: string;
  check: "required" | "recommended" | "format" | "uniqueness";
  severity: Severity;
  message: string;
  formatPattern?: string;
}

export interface ValidationIssue {
  ruleId: string;
  severity: Severity;
  property: string;
  message: string;
}

export interface ValidationResult {
  valid: boolean;
  issues: ValidationIssue[];
}
