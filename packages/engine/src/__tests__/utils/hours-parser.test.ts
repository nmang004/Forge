import { describe, it, expect } from "vitest";
import { parseOpeningHours } from "../../utils/hours-parser.js";

describe("parseOpeningHours", () => {
  it("parses Mon-Fri 8am-5pm", () => {
    const result = parseOpeningHours("Mon-Fri 8am-5pm");
    expect(result).toEqual({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      opens: "08:00",
      closes: "17:00",
    });
  });

  it("parses Monday-Saturday 8:30-17:00", () => {
    const result = parseOpeningHours("Monday-Saturday 8:30-17:00");
    expect(result?.dayOfWeek).toHaveLength(6);
    expect(result?.opens).toBe("08:30");
    expect(result?.closes).toBe("17:00");
  });

  it("parses 24/7", () => {
    const result = parseOpeningHours("24/7");
    expect(result?.dayOfWeek).toHaveLength(7);
    expect(result?.opens).toBe("00:00");
    expect(result?.closes).toBe("23:59");
  });

  it("returns null for unparseable input", () => {
    expect(parseOpeningHours("Call for hours")).toBeNull();
    expect(parseOpeningHours("")).toBeNull();
  });

  it("returns null for null input", () => {
    expect(parseOpeningHours(null)).toBeNull();
  });
});
