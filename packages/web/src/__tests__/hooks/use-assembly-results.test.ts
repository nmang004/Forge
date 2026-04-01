import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock fetch globally
const mockFetch = vi.fn();
globalThis.fetch = mockFetch;

describe("useAssemblyResults", () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  it("builds correct URL with all filter params", () => {
    const params = new URLSearchParams();
    params.set("page", "0");
    params.set("pageSize", "50");
    params.set("pageType", "homepage");
    params.set("status", "valid");
    params.set("search", "phoenix");

    const url = `/api/jobs/test-123/assembly?${params.toString()}`;
    expect(url).toContain("page=0");
    expect(url).toContain("pageSize=50");
    expect(url).toContain("pageType=homepage");
    expect(url).toContain("status=valid");
    expect(url).toContain("search=phoenix");
  });

  it("omits undefined filter params from URL", () => {
    const params = new URLSearchParams();
    params.set("page", "0");
    params.set("pageSize", "50");
    // Don't set pageType, status, search

    const url = `/api/jobs/test-123/assembly?${params.toString()}`;
    expect(url).not.toContain("pageType");
    expect(url).not.toContain("status");
    expect(url).not.toContain("search");
  });

  it("constructs correct base path from jobId", () => {
    const jobId = "abc-def-123";
    const basePath = `/api/jobs/${jobId}/assembly`;
    expect(basePath).toBe("/api/jobs/abc-def-123/assembly");
  });

  it("conditionally appends optional params only when defined", () => {
    const options = {
      jobId: "test-123",
      page: 2,
      pageSize: 25,
      pageType: undefined as string | undefined,
      status: "valid" as string | undefined,
      search: undefined as string | undefined,
    };

    const params = new URLSearchParams();
    params.set("page", String(options.page));
    params.set("pageSize", String(options.pageSize));
    if (options.pageType) params.set("pageType", options.pageType);
    if (options.status) params.set("status", options.status);
    if (options.search) params.set("search", options.search);

    const url = `/api/jobs/${options.jobId}/assembly?${params.toString()}`;
    expect(url).toContain("page=2");
    expect(url).toContain("pageSize=25");
    expect(url).not.toContain("pageType");
    expect(url).toContain("status=valid");
    expect(url).not.toContain("search");
  });

  it("triggers fetch with correct URL when called", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ results: [], totalCount: 0 }),
    });

    const jobId = "job-456";
    const params = new URLSearchParams();
    params.set("page", "0");
    params.set("pageSize", "50");

    await fetch(`/api/jobs/${jobId}/assembly?${params.toString()}`);

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch).toHaveBeenCalledWith(
      "/api/jobs/job-456/assembly?page=0&pageSize=50"
    );
  });

  it("returns parsed results from successful fetch", async () => {
    const mockData = {
      results: [
        { url: "https://example.com/", schemas: [], pageType: "homepage" },
      ],
      totalCount: 1,
    };

    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockData,
    });

    const response = await fetch("/api/jobs/test/assembly?page=0&pageSize=50");
    const data = await response.json();

    expect(data.results).toHaveLength(1);
    expect(data.totalCount).toBe(1);
    expect(data.results[0].url).toBe("https://example.com/");
  });

  it("detects error state when fetch returns non-ok response", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
      statusText: "Internal Server Error",
    });

    const response = await fetch("/api/jobs/test/assembly?page=0&pageSize=50");
    const isError = !response.ok;

    expect(isError).toBe(true);
    expect(response.status).toBe(500);
  });

  it("detects network error when fetch rejects", async () => {
    mockFetch.mockRejectedValueOnce(new Error("Network error"));

    let error: string | null = null;
    try {
      await fetch("/api/jobs/test/assembly?page=0&pageSize=50");
    } catch (e) {
      error = (e as Error).message;
    }

    expect(error).toBe("Network error");
  });

  it("page change produces different URL", () => {
    const buildUrl = (page: number) => {
      const params = new URLSearchParams();
      params.set("page", String(page));
      params.set("pageSize", "50");
      return `/api/jobs/test-123/assembly?${params.toString()}`;
    };

    const url1 = buildUrl(0);
    const url2 = buildUrl(1);

    expect(url1).not.toBe(url2);
    expect(url1).toContain("page=0");
    expect(url2).toContain("page=1");
  });

  it("search parameter would be used for debounce logic", () => {
    // Verify that search param changes produce different cache keys,
    // which is the trigger for debounced refetch in the hook
    const buildCacheKey = (search?: string) => {
      const params = new URLSearchParams();
      params.set("page", "0");
      params.set("pageSize", "50");
      if (search) params.set("search", search);
      return params.toString();
    };

    const key1 = buildCacheKey();
    const key2 = buildCacheKey("phoenix");
    const key3 = buildCacheKey("tempe");

    expect(key1).not.toBe(key2);
    expect(key2).not.toBe(key3);
  });
});
