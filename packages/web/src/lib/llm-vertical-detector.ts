/**
 * Vertical auto-detection using keyword matching + Gemini LLM fallback.
 */

import { Vertical } from "@forge/engine";
import { geminiRequest } from "./llm-client";

const VERTICAL_SCHEMA = {
  type: "object",
  properties: {
    vertical: { type: "string", enum: ["home_services", "legal", "unknown"] },
    confidence: { type: "number" },
  },
  required: ["vertical", "confidence"],
};

const LEGAL_KEYWORDS = [
  "law firm", "attorney", "lawyer", "legal service", "law office",
  "injury", "defense", "litigation", "counsel",
];

const HOME_KEYWORDS = [
  "pest control", "hvac", "plumbing", "plumber", "electrician",
  "roofing", "roofer", "landscaping", "lawn", "cleaning",
  "restoration", "handyman", "garage door", "air conditioning",
  "heating", "cooling", "exterminator", "termite", "mosquito",
];

/**
 * Detect the vertical of a website from domain, homepage title, and description.
 * Tries keyword matching first, falls back to LLM for ambiguous cases.
 */
export async function detectVertical(
  homepageTitle: string | null,
  metaDescription: string | null,
  domain: string
): Promise<{ vertical: Vertical; confidence: number }> {
  // Quick keyword check first
  const quick = quickCheck(domain, homepageTitle, metaDescription);
  if (quick) return quick;

  // LLM fallback
  let content = `Domain: ${domain}`;
  if (homepageTitle) content += `\nTitle: ${homepageTitle}`;
  if (metaDescription) content += `\nDescription: ${metaDescription}`;

  const response = await geminiRequest<{ vertical: string; confidence: number }>(
    `Determine the business vertical. Respond with "home_services" (pest control, HVAC, plumbing, electrical, roofing, landscaping, etc.), "legal" (law firms, attorneys), or "unknown". Be decisive.`,
    content,
    VERTICAL_SCHEMA,
    "minimal"
  );

  if (response) {
    const map: Record<string, Vertical> = {
      home_services: Vertical.HOME_SERVICES,
      legal: Vertical.LEGAL,
      unknown: Vertical.UNKNOWN,
    };
    return {
      vertical: map[response.vertical] ?? Vertical.UNKNOWN,
      confidence: Math.min(Math.max(response.confidence, 0), 1),
    };
  }

  return { vertical: Vertical.UNKNOWN, confidence: 0 };
}

function quickCheck(
  domain: string,
  title: string | null,
  description: string | null
): { vertical: Vertical; confidence: number } | null {
  const combined = `${domain} ${title || ""} ${description || ""}`.toLowerCase();

  const legalHits = LEGAL_KEYWORDS.filter((k) => combined.includes(k)).length;
  const homeHits = HOME_KEYWORDS.filter((k) => combined.includes(k)).length;

  if (legalHits >= 2 && homeHits === 0) return { vertical: Vertical.LEGAL, confidence: 0.90 };
  if (homeHits >= 2 && legalHits === 0) return { vertical: Vertical.HOME_SERVICES, confidence: 0.90 };
  if (legalHits >= 1 && homeHits === 0) return { vertical: Vertical.LEGAL, confidence: 0.75 };
  if (homeHits >= 1 && legalHits === 0) return { vertical: Vertical.HOME_SERVICES, confidence: 0.75 };

  return null;
}
