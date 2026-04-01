import { describe, it, expect } from "vitest";
import { ExtractionSource } from "@forge/engine";
import {
  CONFIDENCE_SCORES,
  makeField,
  mergeFields,
  emptyField,
  emptyFields,
} from "../confidence.js";

describe("CONFIDENCE_SCORES", () => {
  it("existing schema has highest confidence", () => {
    expect(CONFIDENCE_SCORES[ExtractionSource.EXISTING_SCHEMA]).toBe(0.95);
  });

  it("semantic HTML is second highest", () => {
    expect(CONFIDENCE_SCORES[ExtractionSource.SEMANTIC_HTML]).toBe(0.85);
  });

  it("CSS selector is third", () => {
    expect(CONFIDENCE_SCORES[ExtractionSource.CSS_SELECTOR]).toBe(0.70);
  });

  it("text pattern is fourth", () => {
    expect(CONFIDENCE_SCORES[ExtractionSource.TEXT_PATTERN]).toBe(0.55);
  });

  it("LLM enriched is lowest", () => {
    expect(CONFIDENCE_SCORES[ExtractionSource.LLM_ENRICHED]).toBe(0.50);
  });
});

describe("makeField", () => {
  it("creates field with value and confidence", () => {
    const field = makeField("test", ExtractionSource.SEMANTIC_HTML);
    expect(field.value).toBe("test");
    expect(field.confidence).toBe(0.85);
    expect(field.source).toBe(ExtractionSource.SEMANTIC_HTML);
  });

  it("null value gets 0 confidence", () => {
    const field = makeField(null, ExtractionSource.SEMANTIC_HTML);
    expect(field.value).toBeNull();
    expect(field.confidence).toBe(0);
  });
});

describe("mergeFields", () => {
  it("higher confidence wins when both have values", () => {
    const schema = makeField("schema-phone", ExtractionSource.EXISTING_SCHEMA);
    const dom = makeField("dom-phone", ExtractionSource.SEMANTIC_HTML);
    const result = mergeFields(dom, schema);
    expect(result.value).toBe("schema-phone");
    expect(result.confidence).toBe(0.95);
  });

  it("existing wins over candidate when confidence is equal", () => {
    const a = makeField("first", ExtractionSource.SEMANTIC_HTML);
    const b = makeField("second", ExtractionSource.SEMANTIC_HTML);
    const result = mergeFields(a, b);
    expect(result.value).toBe("first");
  });

  it("field with value wins over null", () => {
    const withValue = makeField("test", ExtractionSource.TEXT_PATTERN);
    const empty = emptyField();
    expect(mergeFields(empty, withValue).value).toBe("test");
    expect(mergeFields(withValue, empty).value).toBe("test");
  });
});

describe("emptyFields", () => {
  it("creates all 14 fields as empty", () => {
    const fields = emptyFields();
    expect(fields.businessName.value).toBeNull();
    expect(fields.streetAddress.value).toBeNull();
    expect(fields.phone.value).toBeNull();
    expect(fields.hours.value).toBeNull();
    expect(fields.serviceName.value).toBeNull();
    expect(fields.attorneyName.value).toBeNull();
    expect(fields.breadcrumbs.value).toBeNull();
    expect(fields.socialLinks.value).toBeNull();
  });
});
