/**
 * Phase execution coordinator for the async job orchestration pipeline.
 * Each phase runs as a separate serverless function invocation to stay
 * within Vercel's timeout limits. Phase transitions are fire-and-forget
 * via internal API calls.
 *
 * Architecture spec Section 2.5.
 */

import {
  type JobPhase,
  type SitemapFetcher,
  type ClassifiedURL,
  type ExtractionResult,
  type GeneratedSchema,
  type ValidationIssue,
  Vertical,
  PageType,
  Severity,
  discoverAndFilter,
  classifyAllUrls,
  extractDomain,
} from "@forge/engine";
import { assembleAllPages } from "@forge/engine";
import {
  readJobMeta,
  updateJobMeta,
  writeActionableUrls,
  readActionableUrls,
  writeClassifications,
  readClassifications,
  writeExtractionChunk,
  readExtractionChunk,
  writeAssemblyResults,
  readAssemblyResults,
} from "./blob-client";

// ---------------------------------------------------------------------------
// Phase sequence
// ---------------------------------------------------------------------------

const PHASE_ORDER: JobPhase[] = [
  "discovery",
  "classification",
  "extraction",
  "assembly",
  "validation",
  "complete",
];

function nextPhaseAfter(current: JobPhase): JobPhase | null {
  const idx = PHASE_ORDER.indexOf(current);
  if (idx === -1 || idx >= PHASE_ORDER.length - 1) return null;
  return PHASE_ORDER[idx + 1];
}

// ---------------------------------------------------------------------------
// Phase trigger (fire-and-forget)
// ---------------------------------------------------------------------------

/**
 * Trigger execution of the next phase via an internal API call.
 * The call is fire-and-forget: this function returns immediately
 * without waiting for the next phase to complete.
 *
 * @param jobId - The job identifier
 * @param nextPhase - The phase to trigger
 */
export async function triggerNextPhase(
  jobId: string,
  nextPhase: JobPhase
): Promise<void> {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  const secret = process.env.INTERNAL_SECRET;

  if (!appUrl) {
    throw new Error("NEXT_PUBLIC_APP_URL is not configured");
  }
  if (!secret) {
    throw new Error("INTERNAL_SECRET is not configured");
  }

  const resp = await fetch(`${appUrl}/api/jobs/${jobId}/phases/${nextPhase}`, {
    method: "POST",
    headers: {
      "x-forge-internal": secret,
      "Content-Type": "application/json",
    },
  });

  if (!resp.ok) {
    const body = await resp.text().catch(() => "");
    throw new Error(
      `Phase trigger failed: ${nextPhase} returned HTTP ${resp.status}${body ? `: ${body}` : ""}`
    );
  }
}

// ---------------------------------------------------------------------------
// Fetcher factory
// ---------------------------------------------------------------------------

/**
 * Create a SitemapFetcher using the global fetch API with AbortController timeout.
 */
function createFetcher(): SitemapFetcher {
  return async (url: string, timeoutMs: number) => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const resp = await fetch(url, {
        signal: controller.signal,
        headers: { "User-Agent": "Forge/1.0 (Schema Generator)" },
      });
      const text = await resp.text();
      return { status: resp.status, text, ok: resp.ok };
    } finally {
      clearTimeout(timeout);
    }
  };
}

// ---------------------------------------------------------------------------
// Phase dispatcher
// ---------------------------------------------------------------------------

/**
 * Execute a specific phase for a job. Called by the internal phase route.
 * Each phase reads state, performs work, writes results, and triggers the next phase.
 *
 * @param jobId - The job identifier
 * @param phase - The phase to execute
 */
export async function executePhase(
  jobId: string,
  phase: JobPhase
): Promise<void> {
  switch (phase) {
    case "discovery":
      return executeDiscovery(jobId);
    case "classification":
      return executeClassification(jobId);
    case "extraction":
      return executeExtraction(jobId);
    case "assembly":
      return executeAssembly(jobId);
    case "validation":
      return executeValidation(jobId);
    case "complete":
    case "failed":
      // Terminal states — nothing to execute
      return;
  }
}

// ---------------------------------------------------------------------------
// Discovery phase
// ---------------------------------------------------------------------------

async function executeDiscovery(jobId: string): Promise<void> {
  try {
    const meta = await readJobMeta(jobId);
    if (!meta) throw new Error(`Job ${jobId} not found`);

    const fetcher = createFetcher();

    const discoveryResult = await discoverAndFilter(
      { url: meta.domain },
      {
        patterns: meta.config.exclusionPatterns.length > 0
          ? meta.config.exclusionPatterns
          : undefined,
      },
      fetcher
    );

    // Store actionable URLs in a separate blob (keeps meta < 5KB)
    await writeActionableUrls(jobId, discoveryResult.actionableUrls);

    // Update meta with discovery results
    await updateJobMeta(jobId, (m) => ({
      ...m,
      phase: "classification" as JobPhase,
      progress: {
        ...m.progress,
        totalUrls: discoveryResult.sitemapResult.urls.length,
        filteredUrls: discoveryResult.filterResult.totalExcluded,
        actionableUrls: discoveryResult.actionableUrls.length,
      },
      filteringSummary: discoveryResult.filteringSummary,
    }));

    await triggerNextPhase(jobId, "classification");
  } catch (err) {
    await failJob(jobId, err);
  }
}

// ---------------------------------------------------------------------------
// Classification phase
// ---------------------------------------------------------------------------

async function executeClassification(jobId: string): Promise<void> {
  try {
    const meta = await readJobMeta(jobId);
    if (!meta) throw new Error(`Job ${jobId} not found`);

    const actionableUrls = await readActionableUrls(jobId);
    if (!actionableUrls) throw new Error(`Actionable URLs blob not found for job ${jobId}`);

    let vertical = meta.vertical === Vertical.UNKNOWN
      ? Vertical.UNKNOWN
      : meta.vertical;

    // Auto-detect vertical if unknown and LLM is enabled
    if (vertical === Vertical.UNKNOWN && meta.config.llmEnrichment) {
      try {
        const { detectVertical } = await import("./llm-vertical-detector");
        const detection = await detectVertical(null, null, meta.domain);
        if (detection.vertical !== Vertical.UNKNOWN) {
          vertical = detection.vertical;
          await updateJobMeta(jobId, (m) => ({ ...m, vertical }));
        }
      } catch (err) {
        console.warn(`[orchestrator] Vertical detection failed, using UNKNOWN:`, err);
      }
    }

    // If still unknown, default to HOME_SERVICES
    if (vertical === Vertical.UNKNOWN) {
      vertical = Vertical.HOME_SERVICES;
      await updateJobMeta(jobId, (m) => ({ ...m, vertical }));
    }

    const result = classifyAllUrls({
      vertical,
      urls: actionableUrls,
    });

    // LLM classification fallback for unclassified URLs
    if (meta.config.llmEnrichment) {
      const unclassified = result.classifications.filter(
        (c) => c.pageType === PageType.UNCLASSIFIED
      );

      if (unclassified.length > 0) {
        console.log(`[orchestrator] ${unclassified.length} URLs need LLM classification (${Math.ceil(unclassified.length / 200)} batches)`);

        // Classify with LLM — uses URL paths only, no metadata fetch needed
        const { classifyUrlsWithLLM } = await import("./llm-classifier");
        const llmResults = await classifyUrlsWithLLM(
          unclassified.map((c) => c.url),
          vertical
        );

        // Merge LLM results back — replace unclassified entries
        const llmMap = new Map(llmResults.map((r) => [r.url, r]));
        for (let i = 0; i < result.classifications.length; i++) {
          const current = result.classifications[i];
          if (current.pageType === PageType.UNCLASSIFIED) {
            const llmResult = llmMap.get(current.url);
            if (llmResult && llmResult.pageType !== PageType.UNCLASSIFIED) {
              result.classifications[i] = llmResult;
            }
          }
        }

        // Re-run URL tree builder for newly classified URLs
        const { buildUrlTree } = await import("@forge/engine");
        buildUrlTree(result.classifications);

        // Log LLM usage
        const { getUsageStats, resetUsageStats } = await import("./llm-client");
        const usage = getUsageStats();
        console.log(`[orchestrator] LLM usage: ${usage.totalRequests} requests, $${usage.estimatedCostUsd.toFixed(4)}`);
        resetUsageStats();
      }
    }

    await writeClassifications(jobId, result.classifications);

    // Pre-compute extraction chunk count so it's in meta BEFORE extraction dispatches
    const extractable = result.classifications.filter(
      (c) => c.pageType !== PageType.UTILITY && c.pageType !== PageType.UNCLASSIFIED
    );
    const chunkSize = 10; // Must match the Worker's CHUNK_SIZE
    const totalChunks = extractable.length > 0 ? Math.ceil(extractable.length / chunkSize) : 0;

    await updateJobMeta(jobId, (m) => ({
      ...m,
      phase: "extraction" as JobPhase,
      progress: {
        ...m.progress,
        classifiedCount: result.classifications.length,
      },
      extraction: {
        ...m.extraction,
        totalChunks,
        completedChunks: 0,
      },
    }));

    await triggerNextPhase(jobId, "extraction");
  } catch (err) {
    await failJob(jobId, err);
  }
}

// ---------------------------------------------------------------------------
// Extraction phase (synchronous with self-relay)
// ---------------------------------------------------------------------------

/** Time budget before triggering a self-relay (250s of 300s max). */
const EXTRACTION_TIME_BUDGET_MS = 250_000;

/** Timeout for each Worker request. */
const WORKER_REQUEST_TIMEOUT_MS = 30_000;

function chunkArray<T>(arr: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

async function executeExtraction(jobId: string): Promise<void> {
  const startTime = Date.now();

  try {
    const meta = await readJobMeta(jobId);
    if (!meta) throw new Error(`Job ${jobId} not found`);

    const classifications = await readClassifications(jobId);
    if (!classifications) throw new Error(`Classifications not found for job ${jobId}`);

    // Filter to extractable page types (exclude utility and unclassified)
    const extractable = classifications.filter(
      (c: ClassifiedURL) =>
        c.pageType !== PageType.UTILITY && c.pageType !== PageType.UNCLASSIFIED
    );

    if (extractable.length === 0) {
      await updateJobMeta(jobId, (m) => ({
        ...m,
        phase: "complete" as JobPhase,
        completedAt: new Date().toISOString(),
      }));
      return;
    }

    const chunkSize = meta.extraction.chunkSize || 10;
    const chunks = chunkArray(extractable, chunkSize);

    // Ensure totalChunks is set
    if (meta.extraction.totalChunks !== chunks.length) {
      await updateJobMeta(jobId, (m) => ({
        ...m,
        extraction: {
          ...m.extraction,
          totalChunks: chunks.length,
        },
      }));
    }

    const workerUrl = process.env.CF_WORKER_URL;
    if (!workerUrl) throw new Error("CF_WORKER_URL is not configured");

    // Resume from where we left off (for self-relay re-entry).
    // Use meta.completedChunks — reliable since only one function writes at a time.
    const startChunk = meta.extraction.completedChunks;

    console.log(
      `[orchestrator] Extraction: processing chunks ${startChunk}-${chunks.length - 1} ` +
      `(${chunks.length - startChunk} remaining of ${chunks.length} total)`
    );

    // Process chunks sequentially — Worker returns results synchronously
    for (let i = startChunk; i < chunks.length; i++) {
      // Time budget check — relay to a new function invocation if running long.
      // Fire-and-forget: don't await the relay response (it would block this
      // invocation until the next one completes its entire extraction loop).
      if (Date.now() - startTime > EXTRACTION_TIME_BUDGET_MS) {
        console.log(`[orchestrator] Time budget reached at chunk ${i}/${chunks.length}, triggering relay`);
        triggerNextPhase(jobId, "extraction").catch((err) => {
          console.error(`[orchestrator] Relay trigger failed:`, err);
        });
        return;
      }

      const chunk = chunks[i];

      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), WORKER_REQUEST_TIMEOUT_MS);

        const resp = await fetch(`${workerUrl}/extract`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({ urls: chunk }),
        });

        clearTimeout(timeout);

        if (!resp.ok) {
          console.error(`[orchestrator] Worker returned ${resp.status} for chunk ${i}`);
          // Write empty chunk as failure marker and continue
          await writeExtractionChunk(jobId, i, []);
          await updateJobMeta(jobId, (m) => ({
            ...m,
            progress: {
              ...m.progress,
              extractionFailedCount: m.progress.extractionFailedCount + chunk.length,
            },
            extraction: { ...m.extraction, completedChunks: i + 1 },
          }));
          continue;
        }

        const data = await resp.json();
        const results: ExtractionResult[] = data.results ?? [];

        await writeExtractionChunk(jobId, i, results);

        const successCount = results.filter((r) => r.success).length;
        const failCount = results.length - successCount;

        await updateJobMeta(jobId, (m) => ({
          ...m,
          progress: {
            ...m.progress,
            extractedCount: m.progress.extractedCount + successCount,
            extractionFailedCount: m.progress.extractionFailedCount + failCount,
          },
          extraction: { ...m.extraction, completedChunks: i + 1 },
        }));
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.error(`[orchestrator] Chunk ${i} failed: ${msg}`);
        // Write empty chunk and continue
        await writeExtractionChunk(jobId, i, []);
        await updateJobMeta(jobId, (m) => ({
          ...m,
          progress: {
            ...m.progress,
            extractionFailedCount: m.progress.extractionFailedCount + chunk.length,
          },
          extraction: { ...m.extraction, completedChunks: i + 1 },
        }));
      }
    }

    // All chunks processed — run assembly directly (no HTTP trigger).
    // Avoids Vercel's infinite loop detection from chained HTTP calls
    // to the same phase route.
    await executeAssembly(jobId);
  } catch (err) {
    await failJob(jobId, err);
  }
}

// ---------------------------------------------------------------------------
// Assembly phase
// ---------------------------------------------------------------------------

async function executeAssembly(jobId: string): Promise<void> {
  try {
    const meta = await readJobMeta(jobId);
    if (!meta) throw new Error(`Job ${jobId} not found`);

    const classifications = await readClassifications(jobId);
    if (!classifications) throw new Error(`Classifications not found for job ${jobId}`);

    // Read all extraction chunks in parallel (batches of 20 to avoid overwhelming Blob)
    const allExtractions: ExtractionResult[] = [];
    const totalChunks = meta.extraction.totalChunks;
    const PARALLEL_READS = 20;

    for (let batch = 0; batch < totalChunks; batch += PARALLEL_READS) {
      const indices = Array.from(
        { length: Math.min(PARALLEL_READS, totalChunks - batch) },
        (_, i) => batch + i
      );
      const results = await Promise.all(
        indices.map((i) => readExtractionChunk(jobId, i))
      );
      for (const chunk of results) {
        if (chunk) allExtractions.push(...chunk);
      }
    }

    const domain = extractDomain(meta.domain);
    const siteUrl = `https://${domain}`;

    const assemblyResults = assembleAllPages({
      classifications,
      extractions: allExtractions,
      vertical: meta.vertical,
      siteUrl,
    });

    await writeAssemblyResults(jobId, assemblyResults);

    // Compute assembly stats
    let assembledCount = 0;
    let validCount = 0;
    let warningCount = 0;
    let errorCount = 0;
    let skippedCount = 0;

    for (const result of assemblyResults) {
      if (result.schemas.length === 0) {
        skippedCount++;
        continue;
      }
      assembledCount++;
      const hasError = result.schemas.some((s: GeneratedSchema) =>
        s.validation.issues.some((i: ValidationIssue) => i.severity === Severity.ERROR)
      );
      const hasWarning = result.schemas.some((s: GeneratedSchema) =>
        s.validation.issues.some((i: ValidationIssue) => i.severity === Severity.WARNING)
      );
      if (hasError) errorCount++;
      else if (hasWarning) warningCount++;
      else validCount++;
    }

    await updateJobMeta(jobId, (m) => ({
      ...m,
      progress: {
        ...m.progress,
        assembledCount,
        validCount,
        warningCount,
        errorCount,
        skippedCount,
      },
    }));

    // Run validation directly (no HTTP trigger)
    await executeValidation(jobId);
  } catch (err) {
    await failJob(jobId, err);
  }
}

// ---------------------------------------------------------------------------
// Validation phase
// ---------------------------------------------------------------------------

async function executeValidation(jobId: string): Promise<void> {
  try {
    const meta = await readJobMeta(jobId);
    if (!meta) throw new Error(`Job ${jobId} not found`);

    // Recompute assembly stats from the actual results to ensure
    // they're correct even if assembly's meta update was lost.
    const assemblyResults = await readAssemblyResults(jobId);
    let assembledCount = 0;
    let validCount = 0;
    let warningCount = 0;
    let errorCount = 0;
    let skippedCount = 0;

    if (assemblyResults) {
      for (const result of assemblyResults) {
        if (result.schemas.length === 0) {
          skippedCount++;
          continue;
        }
        assembledCount++;
        const hasError = result.schemas.some((s: GeneratedSchema) =>
          s.validation.issues.some((i: ValidationIssue) => i.severity === Severity.ERROR)
        );
        const hasWarning = result.schemas.some((s: GeneratedSchema) =>
          s.validation.issues.some((i: ValidationIssue) => i.severity === Severity.WARNING)
        );
        if (hasError) errorCount++;
        else if (hasWarning) warningCount++;
        else validCount++;
      }
    }

    // Write stats + completion in one atomic update
    await updateJobMeta(jobId, (m) => ({
      ...m,
      phase: "complete" as JobPhase,
      completedAt: new Date().toISOString(),
      progress: {
        ...m.progress,
        assembledCount,
        validCount,
        warningCount,
        errorCount,
        skippedCount,
      },
    }));

    // Fire Slack notification if configured
    if (meta.config.notifyOnComplete) {
      const webhookUrl = process.env.SLACK_NOTIFICATION_WEBHOOK_URL;
      if (webhookUrl) {
        try {
          const { sendCompletionNotification } = await import("./slack-webhook");
          await sendCompletionNotification(jobId, meta, webhookUrl);
        } catch (err) {
          console.error(`[orchestrator] Slack notification failed for job ${jobId}:`, err);
        }
      }
    }
  } catch (err) {
    await failJob(jobId, err);
  }
}

// ---------------------------------------------------------------------------
// Error handling
// ---------------------------------------------------------------------------

async function failJob(jobId: string, err: unknown): Promise<void> {
  const message = err instanceof Error ? err.message : String(err);
  console.error(`[orchestrator] Phase failed for job ${jobId}:`, message);

  try {
    await updateJobMeta(jobId, (m) => ({
      ...m,
      phase: "failed" as JobPhase,
      error: message,
    }));
  } catch (updateErr) {
    console.error(`[orchestrator] Failed to update meta for job ${jobId}:`, updateErr);
  }
}
