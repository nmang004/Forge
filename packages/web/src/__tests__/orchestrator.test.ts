import { describe, it, expect, vi, beforeEach } from "vitest";
import type { JobMeta } from "@forge/engine";
import { Vertical } from "@forge/engine";

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

const mockMeta: JobMeta = {
  jobId: "test-job-1",
  phase: "discovery",
  progress: {
    totalUrls: 0,
    filteredUrls: 0,
    actionableUrls: 0,
    classifiedCount: 0,
    extractedCount: 0,
    extractionFailedCount: 0,
    assembledCount: 0,
    validCount: 0,
    warningCount: 0,
    errorCount: 0,
    skippedCount: 0,
  },
  domain: "example.com",
  vertical: Vertical.HOME_SERVICES,
  startedAt: "2026-03-29T00:00:00.000Z",
  updatedAt: "2026-03-29T00:00:00.000Z",
  config: {
    exclusionPatterns: [],
    browserRendering: false,
    llmEnrichment: true,
    notifyOnComplete: false,
  },
  extraction: { totalChunks: 0, completedChunks: 0, chunkSize: 50 },
};

let storedMeta: JobMeta | null = { ...mockMeta };
let storedUrls: string[] | null = null;
let storedClassifications: unknown[] | null = null;

vi.mock("@/lib/blob-client", () => ({
  readJobMeta: vi.fn(async () => storedMeta),
  writeJobMeta: vi.fn(async (_id: string, meta: JobMeta) => {
    storedMeta = meta;
  }),
  updateJobMeta: vi.fn(async (_id: string, updater: (m: JobMeta) => JobMeta) => {
    if (!storedMeta) throw new Error("Job not found");
    storedMeta = { ...updater(storedMeta), updatedAt: new Date().toISOString() };
    return storedMeta;
  }),
  writeActionableUrls: vi.fn(async (_id: string, urls: string[]) => {
    storedUrls = urls;
  }),
  readActionableUrls: vi.fn(async () => storedUrls),
  writeClassifications: vi.fn(async (_id: string, c: unknown[]) => {
    storedClassifications = c;
  }),
  readClassifications: vi.fn(async () => storedClassifications),
}));

vi.mock("@forge/engine", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@forge/engine")>();
  return {
    ...actual,
    discoverAndFilter: vi.fn(async () => ({
      sitemapResult: {
        urls: [
          "https://example.com/",
          "https://example.com/services/pest-control",
          "https://example.com/blog/post-1",
        ],
        sitemapUrl: "https://example.com/sitemap.xml",
        childSitemapsFound: 0,
        childSitemapsFailed: 0,
        errors: [],
        parseTimeMs: 100,
      },
      filterResult: {
        actionableUrls: [
          "https://example.com/",
          "https://example.com/services/pest-control",
        ],
        excludedUrls: ["https://example.com/blog/post-1"],
        excludedByPattern: { "/blog/": 1 },
        totalInput: 3,
        totalExcluded: 1,
        totalActionable: 2,
      },
      filteringSummary: {
        totalFound: 3,
        excludedByPattern: { "/blog/": 1 },
        actionable: 2,
      },
      actionableUrls: [
        "https://example.com/",
        "https://example.com/services/pest-control",
      ],
    })),
  };
});

// Stub global fetch for triggerNextPhase
vi.stubGlobal("fetch", vi.fn(async () => new Response("ok")));

// Set required env vars for triggerNextPhase
process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
process.env.INTERNAL_SECRET = "test-secret";

const { executePhase } = await import("@/lib/orchestrator");

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

beforeEach(() => {
  storedMeta = { ...mockMeta };
  storedUrls = null;
  storedClassifications = null;
  vi.clearAllMocks();
});

describe("executePhase - discovery", () => {
  it("stores actionable URLs and updates meta with discovery results", async () => {
    await executePhase("test-job-1", "discovery");

    expect(storedUrls).toEqual([
      "https://example.com/",
      "https://example.com/services/pest-control",
    ]);
    expect(storedMeta!.progress.totalUrls).toBe(3);
    expect(storedMeta!.progress.filteredUrls).toBe(1);
    expect(storedMeta!.progress.actionableUrls).toBe(2);
    expect(storedMeta!.filteringSummary).toBeDefined();
    expect(storedMeta!.phase).toBe("classification");
  });

  it("triggers classification phase after discovery", async () => {
    await executePhase("test-job-1", "discovery");

    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining("/phases/classification"),
      expect.objectContaining({ method: "POST" })
    );
  });
});

describe("executePhase - classification", () => {
  it("classifies URLs and triggers extraction phase", async () => {
    // Set up state as if discovery already ran
    storedMeta = { ...mockMeta, phase: "classification" };
    storedUrls = [
      "https://example.com/",
      "https://example.com/services/pest-control",
    ];

    await executePhase("test-job-1", "classification");

    expect(storedClassifications).not.toBeNull();
    expect(storedClassifications!.length).toBe(2);
    expect(storedMeta!.progress.classifiedCount).toBe(2);
    // Classification now triggers extraction instead of completing
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining("/phases/extraction"),
      expect.objectContaining({ method: "POST" })
    );
  });
});

describe("executePhase - error handling", () => {
  it("sets phase to failed when discovery throws", async () => {
    const { discoverAndFilter } = await import("@forge/engine");
    vi.mocked(discoverAndFilter).mockRejectedValueOnce(
      new Error("Sitemap not found")
    );

    await executePhase("test-job-1", "discovery");

    expect(storedMeta!.phase).toBe("failed");
    expect(storedMeta!.error).toContain("Sitemap not found");
  });

  it("sets phase to failed when classification throws", async () => {
    storedMeta = { ...mockMeta, phase: "classification" };
    storedUrls = null; // Force error: no actionable URLs

    await executePhase("test-job-1", "classification");

    expect(storedMeta!.phase).toBe("failed");
    expect(storedMeta!.error).toContain("not found");
  });
});

describe("executePhase - assembly", () => {
  it("assembly phase fails gracefully when classifications are missing", async () => {
    storedMeta = {
      ...mockMeta,
      phase: "assembly",
      extraction: { totalChunks: 0, completedChunks: 0, chunkSize: 50 },
    };
    // No classifications stored — should fail

    await executePhase("test-job-1", "assembly");

    expect(storedMeta!.phase).toBe("failed");
    expect(storedMeta!.error).toContain("not found");
  });
});
