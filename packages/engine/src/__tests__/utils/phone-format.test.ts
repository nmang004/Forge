import { describe, it, expect } from "vitest";
import { formatPhoneE164 } from "../../utils/phone-format.js";

describe("formatPhoneE164", () => {
  it("formats 10-digit number", () => {
    expect(formatPhoneE164("5551234567")).toBe("+1-555-123-4567");
  });

  it("formats number with existing country code", () => {
    expect(formatPhoneE164("+15551234567")).toBe("+1-555-123-4567");
  });

  it("formats number with dashes", () => {
    expect(formatPhoneE164("555-123-4567")).toBe("+1-555-123-4567");
  });

  it("formats number with parentheses", () => {
    expect(formatPhoneE164("(555) 123-4567")).toBe("+1-555-123-4567");
  });

  it("formats number with dots", () => {
    expect(formatPhoneE164("555.123.4567")).toBe("+1-555-123-4567");
  });

  it("returns null for invalid input", () => {
    expect(formatPhoneE164("abc")).toBeNull();
    expect(formatPhoneE164("123")).toBeNull();
    expect(formatPhoneE164("")).toBeNull();
  });

  it("returns null for null input", () => {
    expect(formatPhoneE164(null)).toBeNull();
  });
});
