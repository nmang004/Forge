/**
 * Structural JSON-LD validation.
 * Checks: valid object, @context present and correct, @type present.
 */

import { Severity, type ValidationResult, type ValidationIssue } from "../types/validation.js";

/**
 * Run structural validation on a JSON-LD object.
 * These are hard requirements — any failure means the schema is invalid.
 */
export function validateStructure(jsonLd: Record<string, unknown>): ValidationResult {
  const issues: ValidationIssue[] = [];

  if (!jsonLd || typeof jsonLd !== "object") {
    issues.push({
      ruleId: "structural-valid-object",
      severity: Severity.ERROR,
      property: "(root)",
      message: "Schema must be a valid JSON object",
    });
    return { valid: false, issues };
  }

  if (!jsonLd["@context"]) {
    issues.push({
      ruleId: "structural-context-present",
      severity: Severity.ERROR,
      property: "@context",
      message: "Schema must have @context set to https://schema.org",
    });
  } else if (jsonLd["@context"] !== "https://schema.org") {
    issues.push({
      ruleId: "structural-context-value",
      severity: Severity.ERROR,
      property: "@context",
      message: `@context must be "https://schema.org", got "${String(jsonLd["@context"])}"`,
    });
  }

  if (!jsonLd["@type"] || typeof jsonLd["@type"] !== "string" || jsonLd["@type"].trim() === "") {
    issues.push({
      ruleId: "structural-type-present",
      severity: Severity.ERROR,
      property: "@type",
      message: "Schema must have a non-empty @type property",
    });
  }

  return {
    valid: issues.length === 0,
    issues,
  };
}
