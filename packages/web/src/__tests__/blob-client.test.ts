import { describe, it, expect, vi, beforeEach } from "vitest";
import type { JobMeta } from "@forge/engine";
import { Vertical } from "@forge/engine";

// ---------------------------------------------------------------------------
// In-memory blob store mock
// ---------------------------------------------------------------------------

const blobStore = new Map<string, string>();

function makeStream(text: string): ReadableStream<Uint8Array> {
  const encoded = new TextEncoder().encode(text);
  return new ReadableStream({
    start(controller) {
      controller.enqueue(encoded);
      controller.close();
    },
  });
}

vi.mock("@vercel/blob", () => ({
  put: vi.fn(async (pathname: string, body: string) => {
    blobStore.set(pathname, body);
    return { url: `https://blob.vercel-storage.com/${pathname}`, pathname };
  }),
  get: vi.fn(async (pathname: string) => {
    const data = blobStore.get(pathname);
    if (!data) return null;
    return { statusCode: 200, stream: makeStream(data), blob: {} };
  }),
  list: vi.fn(async (opts?: { prefix?: string }) => {
    const prefix = opts?.prefix ?? "";
    const blobs = [...blobStore.keys()]
      .filter((k) => k.startsWith(prefix))
      .map((k) => ({ url: `https://blob.vercel-storage.com/${k}`, pathname: k }));
    return { blobs, hasMore: false, cursor: undefined };
  }),
  del: vi.fn(async (urls: string | string[]) => {
    const urlList = Array.isArray(urls) ? urls : [urls];
    for (const url of urlList) {
      // Extract pathname from URL
      const pathname = url.replace("https://blob.vercel-storage.com/", "");
      blobStore.delete(pathname);
    }
  }),
}));

// Import AFTER mock setup
const {
  writeJobMeta,
  readJobMeta,
  updateJobMeta,
  writeActionableUrls,
  readActionableUrls,
  writeClassifications,
  readClassifications,
  writeExtractionChunk,
  readExtractionChunk,
  deleteJobBlobs,
} = await import("@/lib/blob-client");

function createTestMeta(overrides?: Partial<JobMeta>): JobMeta {
  return {
    jobId: "test-job-123",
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
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

beforeEach(() => {
  blobStore.clear();
});

describe("JobMeta operations", () => {
  it("writeJobMeta + readJobMeta roundtrip", async () => {
    const meta = createTestMeta();
    await writeJobMeta("test-123", meta);
    const read = await readJobMeta("test-123");
    expect(read).toEqual(meta);
  });

  it("readJobMeta returns null for nonexistent job", async () => {
    const result = await readJobMeta("nonexistent");
    expect(result).toBeNull();
  });

  it("updateJobMeta merges correctly", async () => {
    const meta = createTestMeta();
    await writeJobMeta("test-123", meta);

    const updated = await updateJobMeta("test-123", (m) => ({
      ...m,
      phase: "classification",
      progress: { ...m.progress, totalUrls: 100 },
    }));

    expect(updated.phase).toBe("classification");
    expect(updated.progress.totalUrls).toBe(100);
    expect(updated.updatedAt).not.toBe(meta.updatedAt);
  });

  it("updateJobMeta throws for missing job", async () => {
    await expect(
      updateJobMeta("nonexistent", (m) => m)
    ).rejects.toThrow("not found");
  });

  it("writes to correct key path: forge/{jobId}/meta", async () => {
    await writeJobMeta("abc-123", createTestMeta());
    expect(blobStore.has("forge/abc-123/meta")).toBe(true);
  });
});

describe("ActionableUrls operations", () => {
  it("writeActionableUrls + readActionableUrls roundtrip", async () => {
    const urls = ["https://example.com/", "https://example.com/about"];
    await writeActionableUrls("test-123", urls);
    const read = await readActionableUrls("test-123");
    expect(read).toEqual(urls);
  });

  it("readActionableUrls returns null for missing blob", async () => {
    const result = await readActionableUrls("nonexistent");
    expect(result).toBeNull();
  });

  it("writes to correct key path: forge/{jobId}/actionable-urls", async () => {
    await writeActionableUrls("abc-123", []);
    expect(blobStore.has("forge/abc-123/actionable-urls")).toBe(true);
  });
});

describe("Classifications operations", () => {
  it("writeClassifications + readClassifications roundtrip", async () => {
    const classifications = [
      {
        url: "https://example.com/",
        pageType: "homepage" as const,
        confidence: 0.95,
        method: "regex" as const,
      },
    ];
    await writeClassifications("test-123", classifications as never);
    const read = await readClassifications("test-123");
    expect(read).toHaveLength(1);
    expect(read![0].pageType).toBe("homepage");
  });
});

describe("ExtractionChunk operations", () => {
  it("writeExtractionChunk + readExtractionChunk roundtrip", async () => {
    const results = [{ url: "https://example.com/", success: true }];
    await writeExtractionChunk("test-123", 0, results as never);
    const read = await readExtractionChunk("test-123", 0);
    expect(read).toHaveLength(1);
  });

  it("writes to correct key path: forge/{jobId}/extraction/chunk-{n}", async () => {
    await writeExtractionChunk("abc-123", 3, []);
    expect(blobStore.has("forge/abc-123/extraction/chunk-3")).toBe(true);
  });

  it("readExtractionChunk returns null for missing chunk", async () => {
    const result = await readExtractionChunk("test-123", 99);
    expect(result).toBeNull();
  });
});

describe("deleteJobBlobs", () => {
  it("removes all blobs for a job", async () => {
    await writeJobMeta("test-123", createTestMeta());
    await writeActionableUrls("test-123", ["https://example.com/"]);
    expect(blobStore.size).toBe(2);

    await deleteJobBlobs("test-123");
    expect(blobStore.size).toBe(0);
  });
});
