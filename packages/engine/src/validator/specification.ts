/**
 * Specification validator using the versioned rules.json configuration.
 * Checks required/recommended properties and format patterns against
 * Google Rich Results requirements.
 */

import {
  Severity,
  type ValidationResult,
  type ValidationIssue,
  type ValidationRule,
} from "../types/validation.js";
import rawRules from "./rules.json" with { type: "json" };

const allRules = rawRules as ValidationRule[];

/** Known subtypes of LocalBusiness for rule inheritance. */
const LOCAL_BUSINESS_SUBTYPES = new Set([
  "PestControlService", "HVACBusiness", "Plumber", "Electrician",
  "RoofingContractor", "LandscapingBusiness", "GeneralContractor",
  "HomeAndConstructionBusiness", "HousekeepingService", "Locksmith",
  "MovingCompany", "LegalService",
]);

/**
 * Get validation rules that apply to a given schema type.
 * Returns type-specific rules, parent type rules (LocalBusiness subtypes
 * inherit LocalBusiness rules), and wildcard "*" rules.
 */
export function getRulesForType(schemaType: string): ValidationRule[] {
  return allRules.filter((rule) => {
    if (rule.schemaType === "*") return true;
    if (rule.schemaType === schemaType) return true;
    // LocalBusiness subtypes inherit LocalBusiness rules
    if (rule.schemaType === "LocalBusiness" && LOCAL_BUSINESS_SUBTYPES.has(schemaType)) return true;
    return false;
  });
}

/**
 * Access a nested property value using dot notation.
 * e.g., "address.streetAddress" traverses { address: { streetAddress: "..." } }
 */
function getNestedValue(obj: Record<string, unknown>, path: string): unknown {
  return path.split(".").reduce<unknown>(
    (current, key) =>
      current && typeof current === "object"
        ? (current as Record<string, unknown>)[key]
        : undefined,
    obj
  );
}

/**
 * Check if a value is meaningfully present (not null, undefined, or empty string).
 */
function isPresent(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === "string" && value.trim() === "") return false;
  if (Array.isArray(value) && value.length === 0) return false;
  return true;
}

/**
 * Map severity string from rules.json to Severity enum.
 */
function toSeverity(s: string): Severity {
  switch (s) {
    case "error": return Severity.ERROR;
    case "warning": return Severity.WARNING;
    case "info": return Severity.INFO;
    default: return Severity.WARNING;
  }
}

/**
 * Run specification validation on a JSON-LD object using the rule configuration.
 */
export function validateSpecification(
  jsonLd: Record<string, unknown>
): ValidationResult {
  const schemaType = String(jsonLd["@type"] || "");
  const rules = getRulesForType(schemaType);
  const issues: ValidationIssue[] = [];

  for (const rule of rules) {
    const value = getNestedValue(jsonLd, rule.property);
    const severity = toSeverity(rule.severity);

    switch (rule.check) {
      case "required":
        if (!isPresent(value)) {
          issues.push({
            ruleId: rule.id,
            severity,
            property: rule.property,
            message: rule.message,
          });
        }
        break;

      case "recommended":
        if (!isPresent(value)) {
          issues.push({
            ruleId: rule.id,
            severity,
            property: rule.property,
            message: rule.message,
          });
        }
        break;

      case "format":
        if (isPresent(value) && typeof value === "string" && rule.formatPattern) {
          const regex = new RegExp(rule.formatPattern);
          if (!regex.test(value)) {
            issues.push({
              ruleId: rule.id,
              severity,
              property: rule.property,
              message: rule.message,
            });
          }
        }
        break;

      // "uniqueness" is reserved for future use
    }
  }

  const hasErrors = issues.some((i) => i.severity === Severity.ERROR);

  return {
    valid: !hasErrors,
    issues,
  };
}
