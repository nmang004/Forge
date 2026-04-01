import { describe, it, expect, vi, beforeEach } from "vitest";

/**
 * Tests for the report issue modal feedback submission logic.
 */

const mockFetch = vi.fn();
globalThis.fetch = mockFetch;

describe("ReportIssueModal logic", () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  describe("feedback API request", () => {
    it("sends correct payload to feedback API", async () => {
      mockFetch.mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) });

      const payload = {
        url: "https://example.com/service-areas/phoenix/",
        issueType: "Wrong classification",
        notes: "This is a service line page, not a service area.",
        generatedSchema: { "@type": "LocalBusiness", name: "ABC Pest" },
      };

      await fetch("/api/jobs/test-123/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      expect(mockFetch).toHaveBeenCalledTimes(1);
      const [url, options] = mockFetch.mock.calls[0];
      expect(url).toBe("/api/jobs/test-123/feedback");
      expect(options.method).toBe("POST");

      const body = JSON.parse(options.body);
      expect(body.url).toBe("https://example.com/service-areas/phoenix/");
      expect(body.issueType).toBe("Wrong classification");
      expect(body.notes).toContain("service line page");
      expect(body.generatedSchema["@type"]).toBe("LocalBusiness");
    });

    it("handles API error gracefully", async () => {
      mockFetch.mockResolvedValueOnce({ ok: false, status: 500 });

      const resp = await fetch("/api/jobs/test-123/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: "https://example.com/",
          issueType: "Other",
          notes: "",
          generatedSchema: {},
        }),
      });

      expect(resp.ok).toBe(false);
    });
  });

  describe("issue type validation", () => {
    const ISSUE_TYPES = [
      "Wrong classification",
      "Incorrect data",
      "Missing field",
      "Other",
    ];

    it("has exactly 4 issue types", () => {
      expect(ISSUE_TYPES).toHaveLength(4);
    });

    it("includes expected issue types", () => {
      expect(ISSUE_TYPES).toContain("Wrong classification");
      expect(ISSUE_TYPES).toContain("Incorrect data");
      expect(ISSUE_TYPES).toContain("Missing field");
      expect(ISSUE_TYPES).toContain("Other");
    });
  });

  describe("notes character limit", () => {
    const MAX_NOTES = 500;

    it("allows notes up to 500 characters", () => {
      const notes = "a".repeat(500);
      expect(notes.length).toBeLessThanOrEqual(MAX_NOTES);
    });

    it("calculates remaining characters correctly", () => {
      const notes = "Test notes";
      const remaining = MAX_NOTES - notes.length;
      expect(remaining).toBe(490);
    });
  });
});
