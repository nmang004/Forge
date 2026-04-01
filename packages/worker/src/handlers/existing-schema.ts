/**
 * Extracts existing JSON-LD structured data from <script type="application/ld+json"> tags.
 * Highest confidence source (0.95). Handles both flat JSON-LD and @graph arrays.
 */

import { ExtractionSource, type ExtractedField } from "@forge/engine";
import { makeField } from "../confidence.js";

export class ExistingSchemaHandler {
  private schemas: Record<string, unknown>[] = [];
  private currentContent = "";
  private isCapturing = false;

  /** HTMLRewriter element handler for script tags. */
  onElement(element: Element): void {
    const type = element.getAttribute("type");
    if (type?.toLowerCase() === "application/ld+json") {
      this.isCapturing = true;
      this.currentContent = "";
    }
  }

  /** HTMLRewriter text handler — accumulate script content. */
  onText(text: Text): void {
    if (this.isCapturing) {
      this.currentContent += text.text;
      if (text.lastInTextNode) {
        this.flushCurrent();
      }
    }
  }

  private flushCurrent(): void {
    this.isCapturing = false;
    const content = this.currentContent.trim();
    if (!content) return;

    try {
      const parsed = JSON.parse(content);
      if (Array.isArray(parsed)) {
        this.schemas.push(...parsed);
      } else if (parsed["@graph"] && Array.isArray(parsed["@graph"])) {
        this.schemas.push(...parsed["@graph"]);
      } else {
        this.schemas.push(parsed);
      }
    } catch {
      // Malformed JSON-LD — skip gracefully
    }
  }

  /** Get all parsed JSON-LD schema objects. */
  getSchemas(): Record<string, unknown>[] {
    return this.schemas;
  }

  /** Extract field values from existing schemas with 0.95 confidence. */
  getFieldsFromSchemas(): Record<string, ExtractedField> {
    const fields: Record<string, ExtractedField> = {};

    for (const schema of this.schemas) {
      const type = String(schema["@type"] || "").toLowerCase();

      // Business name
      if (schema["name"] && typeof schema["name"] === "string") {
        if (!fields["businessName"]?.value) {
          fields["businessName"] = makeField(schema["name"] as string, ExtractionSource.EXISTING_SCHEMA);
        }
      }

      // Address fields
      const addr = schema["address"] as Record<string, unknown> | undefined;
      if (addr && typeof addr === "object") {
        if (addr["streetAddress"] && !fields["streetAddress"]?.value) {
          fields["streetAddress"] = makeField(String(addr["streetAddress"]), ExtractionSource.EXISTING_SCHEMA);
        }
        if (addr["addressLocality"] && !fields["city"]?.value) {
          fields["city"] = makeField(String(addr["addressLocality"]), ExtractionSource.EXISTING_SCHEMA);
        }
        if (addr["addressRegion"] && !fields["state"]?.value) {
          fields["state"] = makeField(String(addr["addressRegion"]), ExtractionSource.EXISTING_SCHEMA);
        }
        if (addr["postalCode"] && !fields["zip"]?.value) {
          fields["zip"] = makeField(String(addr["postalCode"]), ExtractionSource.EXISTING_SCHEMA);
        }
      }

      // Phone
      if (schema["telephone"] && !fields["phone"]?.value) {
        fields["phone"] = makeField(String(schema["telephone"]), ExtractionSource.EXISTING_SCHEMA);
      }

      // Hours
      const hours = schema["openingHours"] || schema["openingHoursSpecification"];
      if (hours && !fields["hours"]?.value) {
        fields["hours"] = makeField(
          typeof hours === "string" ? hours : JSON.stringify(hours),
          ExtractionSource.EXISTING_SCHEMA
        );
      }

      // Description
      if (schema["description"] && !fields["serviceDescription"]?.value) {
        fields["serviceDescription"] = makeField(String(schema["description"]), ExtractionSource.EXISTING_SCHEMA);
      }

      // Social links (sameAs)
      if (schema["sameAs"] && !fields["socialLinks"]?.value) {
        const sameAs = Array.isArray(schema["sameAs"]) ? schema["sameAs"] : [schema["sameAs"]];
        fields["socialLinks"] = makeField(JSON.stringify(sameAs), ExtractionSource.EXISTING_SCHEMA);
      }

      // Attorney-specific fields
      if (type === "person" || type === "attorney") {
        if (schema["name"] && !fields["attorneyName"]?.value) {
          fields["attorneyName"] = makeField(String(schema["name"]), ExtractionSource.EXISTING_SCHEMA);
        }
        if (schema["jobTitle"] && !fields["attorneyTitle"]?.value) {
          fields["attorneyTitle"] = makeField(String(schema["jobTitle"]), ExtractionSource.EXISTING_SCHEMA);
        }
        if (schema["image"] && !fields["attorneyImageUrl"]?.value) {
          const img = typeof schema["image"] === "string" ? schema["image"] : (schema["image"] as Record<string, unknown>)?.["url"];
          if (img) fields["attorneyImageUrl"] = makeField(String(img), ExtractionSource.EXISTING_SCHEMA);
        }
      }
    }

    return fields;
  }
}
