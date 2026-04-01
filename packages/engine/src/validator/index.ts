/**
 * Combined schema validator. Runs structural and specification checks.
 */

import type { ValidationResult } from "../types/validation.js";
import { validateStructure } from "./structural.js";
import { validateSpecification } from "./specification.js";

export { validateStructure } from "./structural.js";
export { validateSpecification, getRulesForType } from "./specification.js";

/**
 * Run all validation checks on a JSON-LD object.
 * 1. Structural validation (must pass for the schema to be output)
 * 2. Specification validation (warnings/infos don't block output)
 * Returns a merged ValidationResult.
 */
export function validateSchema(jsonLd: Record<string, unknown>): ValidationResult {
  const structural = validateStructure(jsonLd);

  // If structurally invalid, don't bother with spec validation
  if (!structural.valid) {
    return structural;
  }

  const spec = validateSpecification(jsonLd);

  return {
    valid: structural.valid && spec.valid,
    issues: [...structural.issues, ...spec.issues],
  };
}
