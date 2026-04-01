/**
 * Typed Vercel Blob client enforcing the chunked key schema from TDD Section 5.
 *
 * Blob key layout:
 *   forge/{jobId}/meta              — JobMeta (< 5KB, read on every poll)
 *   forge/{jobId}/actionable-urls   — string[] (URL list between discovery → classification)
 *   forge/{jobId}/classified        — ClassifiedURL[] (written once after classification)
 *   forge/{jobId}/extraction/chunk-{n} — ExtractionResult[] (per extraction chunk)
 *   forge/{jobId}/assembly          — AssemblyOutput[] (written once after assembly)
 *
 * Note: @vercel/blob v2.3.2 does not support expiresAt on put().
 * Blob cleanup will be handled by a future cron job using list() + del().
 */

import { put, get, list, del } from "@vercel/blob";
import type { JobMeta } from "@forge/engine";
import type { ClassifiedURL } from "@forge/engine";
import type { ExtractionResult } from "@forge/engine";
import type { AssemblyOutput } from "@forge/engine";

const BLOB_PREFIX = "forge";

// ---------------------------------------------------------------------------
// Key builders
// ---------------------------------------------------------------------------

function metaKey(jobId: string): string {
  return `${BLOB_PREFIX}/${jobId}/meta`;
}

function actionableUrlsKey(jobId: string): string {
  return `${BLOB_PREFIX}/${jobId}/actionable-urls`;
}

function classifiedKey(jobId: string): string {
  return `${BLOB_PREFIX}/${jobId}/classified`;
}

function extractionChunkKey(jobId: string, chunkIndex: number): string {
  return `${BLOB_PREFIX}/${jobId}/extraction/chunk-${chunkIndex}`;
}

function assemblyKey(jobId: string): string {
  return `${BLOB_PREFIX}/${jobId}/assembly`;
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

const RETRY_DELAYS = [200, 500, 1000];

/**
 * Retry an async operation with exponential backoff.
 * Retries on "Too many" errors (Blob concurrency limit).
 */
async function withRetry<T>(fn: () => Promise<T>, label: string): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      const isRetryable = msg.includes("Too man");

      if (!isRetryable || attempt >= RETRY_DELAYS.length) {
        throw err;
      }

      const delay = RETRY_DELAYS[attempt];
      console.warn(`[blob-client] ${label} retry ${attempt + 1} after ${delay}ms: ${msg}`);
      await new Promise((r) => setTimeout(r, delay));
    }
  }
}

/**
 * Read a blob as parsed JSON. Returns null if the blob does not exist
 * or contains invalid JSON. Retries on transient concurrency errors.
 */
async function readBlobJson<T>(pathname: string): Promise<T | null> {
  const result = await withRetry(
    () => get(pathname, { access: "private" }),
    `read(${pathname})`
  );

  if (!result || result.statusCode !== 200 || !result.stream) {
    return null;
  }

  const reader = result.stream.getReader();
  const chunks: Uint8Array[] = [];

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const totalLength = chunks.reduce((sum, c) => sum + c.length, 0);
  const combined = new Uint8Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.length;
  }

  const text = new TextDecoder().decode(combined);
  try {
    return JSON.parse(text) as T;
  } catch {
    console.error(`[blob-client] Failed to parse JSON from blob: ${pathname}`);
    return null;
  }
}

/**
 * Write a JSON-serializable value to a blob.
 * Retries on transient concurrency errors.
 */
async function writeBlobJson(pathname: string, data: unknown): Promise<void> {
  await withRetry(
    () =>
      put(pathname, JSON.stringify(data), {
        access: "private",
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: "application/json",
      }),
    `write(${pathname})`
  );
}

// ---------------------------------------------------------------------------
// Job Meta
// ---------------------------------------------------------------------------

/**
 * Write the full job metadata blob.
 * @param jobId - The job identifier
 * @param meta - Complete JobMeta object
 */
export async function writeJobMeta(jobId: string, meta: JobMeta): Promise<void> {
  await writeBlobJson(metaKey(jobId), meta);
}

/**
 * Read the job metadata blob. Returns null if the job does not exist.
 * This is the only blob read on every poll — must stay < 5KB.
 * @param jobId - The job identifier
 */
export async function readJobMeta(jobId: string): Promise<JobMeta | null> {
  return readBlobJson<JobMeta>(metaKey(jobId));
}

/**
 * Read-modify-write the job metadata blob.
 * Not atomic — acceptable for sequential phase transitions where
 * only one phase writes at a time.
 *
 * @param jobId - The job identifier
 * @param updater - Function that receives current meta and returns updated meta
 * @returns The updated JobMeta
 * @throws If the job meta does not exist
 */
export async function updateJobMeta(
  jobId: string,
  updater: (meta: JobMeta) => JobMeta
): Promise<JobMeta> {
  const current = await readJobMeta(jobId);
  if (!current) {
    throw new Error(`Job ${jobId} not found`);
  }
  const updated = updater(current);
  updated.updatedAt = new Date().toISOString();
  await writeJobMeta(jobId, updated);
  return updated;
}

// ---------------------------------------------------------------------------
// Actionable URLs (discovery → classification data transfer)
// ---------------------------------------------------------------------------

/**
 * Write the filtered actionable URL list. Stored separately from meta
 * because it can be large (5,000+ URLs for enterprise sites).
 */
export async function writeActionableUrls(jobId: string, urls: string[]): Promise<void> {
  await writeBlobJson(actionableUrlsKey(jobId), urls);
}

/**
 * Read the filtered actionable URL list. Returns null if not yet written.
 */
export async function readActionableUrls(jobId: string): Promise<string[] | null> {
  return readBlobJson<string[]>(actionableUrlsKey(jobId));
}

// ---------------------------------------------------------------------------
// Classifications
// ---------------------------------------------------------------------------

/**
 * Write classification results. Written once after the classification phase.
 */
export async function writeClassifications(
  jobId: string,
  classifications: ClassifiedURL[]
): Promise<void> {
  await writeBlobJson(classifiedKey(jobId), classifications);
}

/**
 * Read classification results. Returns null if not yet available.
 */
export async function readClassifications(
  jobId: string
): Promise<ClassifiedURL[] | null> {
  return readBlobJson<ClassifiedURL[]>(classifiedKey(jobId));
}

// ---------------------------------------------------------------------------
// Extraction chunks
// ---------------------------------------------------------------------------

/**
 * Write extraction results for a specific chunk.
 * Each chunk contains results for ~10 URLs.
 */
export async function writeExtractionChunk(
  jobId: string,
  chunkIndex: number,
  results: ExtractionResult[]
): Promise<void> {
  await writeBlobJson(extractionChunkKey(jobId, chunkIndex), results);
}

/**
 * Read extraction results for a specific chunk. Returns null if not yet available.
 */
export async function readExtractionChunk(
  jobId: string,
  chunkIndex: number
): Promise<ExtractionResult[] | null> {
  return readBlobJson<ExtractionResult[]>(extractionChunkKey(jobId, chunkIndex));
}

/**
 * Count completed extraction chunks by listing blob keys.
 * This is race-condition-safe — it counts actual blobs rather than
 * maintaining a counter via read-modify-write.
 */
export async function countExtractionChunks(jobId: string): Promise<number> {
  const prefix = `${BLOB_PREFIX}/${jobId}/extraction/chunk-`;
  let count = 0;
  let cursor: string | undefined;

  do {
    const result = await withRetry(
      () => list({ prefix, cursor }),
      `list(${prefix})`
    );
    count += result.blobs.length;
    cursor = result.hasMore ? result.cursor : undefined;
  } while (cursor);

  return count;
}

// ---------------------------------------------------------------------------
// Assembly results
// ---------------------------------------------------------------------------

/**
 * Write assembly results. Written once after the assembly phase.
 */
export async function writeAssemblyResults(
  jobId: string,
  results: AssemblyOutput[]
): Promise<void> {
  await writeBlobJson(assemblyKey(jobId), results);
}

/**
 * Read assembly results. Returns null if not yet available.
 */
export async function readAssemblyResults(
  jobId: string
): Promise<AssemblyOutput[] | null> {
  return readBlobJson<AssemblyOutput[]>(assemblyKey(jobId));
}

// ---------------------------------------------------------------------------
// Cleanup
// ---------------------------------------------------------------------------

/**
 * Delete all blobs for a job. Uses list() with prefix to find all keys,
 * then del() to remove them.
 */
export async function deleteJobBlobs(jobId: string): Promise<void> {
  const prefix = `${BLOB_PREFIX}/${jobId}/`;
  let cursor: string | undefined;

  do {
    const result = await list({ prefix, cursor });
    if (result.blobs.length > 0) {
      await del(result.blobs.map((b) => b.url));
    }
    cursor = result.hasMore ? result.cursor : undefined;
  } while (cursor);
}
