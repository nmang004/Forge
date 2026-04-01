import { describe, it, expect } from "vitest";
import { detectBusinessSubtype } from "../../assembler/subtype-lookup.js";
import { Vertical } from "../../types/classification.js";

describe("detectBusinessSubtype", () => {
  it("detects pest control from business name", () => {
    expect(detectBusinessSubtype("Acme Pest Control", null, Vertical.HOME_SERVICES))
      .toBe("PestControlService");
  });

  it("detects HVAC from description", () => {
    expect(detectBusinessSubtype("Acme Services", "Professional heating and cooling", Vertical.HOME_SERVICES))
      .toBe("HVACBusiness");
  });

  it("detects plumber", () => {
    expect(detectBusinessSubtype("City Plumbing Co", null, Vertical.HOME_SERVICES))
      .toBe("Plumber");
  });

  it("detects electrician", () => {
    expect(detectBusinessSubtype("Metro Electrical Services", null, Vertical.HOME_SERVICES))
      .toBe("Electrician");
  });

  it("detects roofing contractor", () => {
    expect(detectBusinessSubtype("Best Roofing Company", null, Vertical.HOME_SERVICES))
      .toBe("RoofingContractor");
  });

  it("falls back to HomeAndConstructionBusiness for home services", () => {
    expect(detectBusinessSubtype("Generic Services LLC", null, Vertical.HOME_SERVICES))
      .toBe("HomeAndConstructionBusiness");
  });

  it("returns LegalService for legal vertical", () => {
    expect(detectBusinessSubtype("Smith & Associates Law Firm", null, Vertical.LEGAL))
      .toBe("LegalService");
  });

  it("returns LocalBusiness for unknown vertical", () => {
    expect(detectBusinessSubtype("Some Business", null, Vertical.UNKNOWN))
      .toBe("LocalBusiness");
  });

  it("handles null inputs gracefully", () => {
    expect(detectBusinessSubtype(null, null, Vertical.HOME_SERVICES))
      .toBe("HomeAndConstructionBusiness");
  });
});
