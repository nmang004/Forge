/**
 * LocalBusiness subtype detection based on business name and description.
 * Maps common industry keywords to schema.org subtypes per arch spec Section 5.4.
 */

import { Vertical } from "../types/classification.js";

interface SubtypeEntry {
  keywords: string[];
  subtype: string;
}

/** Ordered by specificity — more specific subtypes first. */
const SUBTYPE_TABLE: SubtypeEntry[] = [
  { keywords: ["pest control", "exterminator", "pest management", "bug", "termite", "mosquito"], subtype: "PestControlService" },
  { keywords: ["hvac", "heating", "cooling", "air conditioning", "furnace"], subtype: "HVACBusiness" },
  { keywords: ["plumbing", "plumber", "drain", "sewer", "water heater"], subtype: "Plumber" },
  { keywords: ["electric", "electrician", "wiring", "electrical"], subtype: "Electrician" },
  { keywords: ["roofing", "roofer", "roof repair", "roof replacement"], subtype: "RoofingContractor" },
  { keywords: ["landscaping", "lawn", "garden", "tree service", "mowing"], subtype: "LandscapingBusiness" },
  { keywords: ["general contractor", "remodeling", "renovation", "construction"], subtype: "GeneralContractor" },
  { keywords: ["cleaning", "maid", "janitorial", "house cleaning"], subtype: "HousekeepingService" },
  { keywords: ["locksmith"], subtype: "Locksmith" },
  { keywords: ["moving", "movers"], subtype: "MovingCompany" },
];

/**
 * Determine the most specific LocalBusiness subtype from business name
 * and description keywords.
 *
 * @param businessName - The extracted business name (may be null)
 * @param metaDescription - The page meta description (may be null)
 * @param vertical - The detected or specified vertical
 * @returns The most specific schema.org LocalBusiness subtype string
 */
export function detectBusinessSubtype(
  businessName: string | null,
  metaDescription: string | null,
  vertical: Vertical
): string {
  const searchText = [businessName, metaDescription]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  if (searchText) {
    for (const entry of SUBTYPE_TABLE) {
      if (entry.keywords.some((kw) => searchText.includes(kw))) {
        return entry.subtype;
      }
    }
  }

  if (vertical === Vertical.HOME_SERVICES) return "HomeAndConstructionBusiness";
  if (vertical === Vertical.LEGAL) return "LegalService";
  return "LocalBusiness";
}

/**
 * @deprecated Use detectBusinessSubtype instead.
 */
export function lookupBusinessSubtype(
  vertical: string,
  businessCategory?: string
): string {
  return detectBusinessSubtype(
    businessCategory ?? null,
    null,
    vertical === "home_services" ? Vertical.HOME_SERVICES :
    vertical === "legal" ? Vertical.LEGAL :
    Vertical.UNKNOWN
  );
}
