/**
 * POST /api/jobs/{id}/reprocess — Trigger selective re-extraction for specific URLs.
 * Calls the Worker synchronously for each URL batch and writes results to Blob.
 */

import { NextResponse } from "next/server";
import type { ExtractionResult } from "@forge/engine";
import {
  readJobMeta,
  readClassifications,
  updateJobMeta,
  writeExtractionChunk,
} from "@/lib/blob-client";

export const maxDuration = 60;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const body = await request.json().catch(() => null);
  if (!body || !Array.isArray(body.urls) || body.urls.length === 0) {
    return NextResponse.json(
      { error: "Request body must include a non-empty 'urls' array" },
      { status: 400 }
    );
  }

  const meta = await readJobMeta(id);
  if (!meta) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  if (meta.phase !== "complete") {
    return NextResponse.json(
      { error: "Can only reprocess completed jobs" },
      { status: 400 }
    );
  }

  const classifications = await readClassifications(id);
  if (!classifications) {
    return NextResponse.json(
      { error: "Classifications not found" },
      { status: 404 }
    );
  }

  // Validate that all requested URLs exist in the job's classifications
  const classifiedUrls = new Set(classifications.map((c) => c.url));
  const invalidUrls = body.urls.filter((u: string) => !classifiedUrls.has(u));
  if (invalidUrls.length > 0) {
    return NextResponse.json(
      { error: `URLs not found in job: ${invalidUrls.slice(0, 5).join(", ")}` },
      { status: 400 }
    );
  }

  const workerUrl = process.env.CF_WORKER_URL;
  if (!workerUrl) {
    return NextResponse.json(
      { error: "Server configuration missing" },
      { status: 500 }
    );
  }

  // Build classification objects for the URLs being reprocessed
  const urlsToReprocess = body.urls as string[];
  const classificationMap = new Map(classifications.map((c) => [c.url, c]));
  const chunk = urlsToReprocess.map((url) => classificationMap.get(url)!);

  // Call Worker synchronously
  try {
    const resp = await fetch(`${workerUrl}/extract`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ urls: chunk }),
    });

    if (!resp.ok) {
      return NextResponse.json(
        { error: `Worker returned ${resp.status}` },
        { status: 502 }
      );
    }

    const data = await resp.json();
    const results: ExtractionResult[] = data.results ?? [];

    // Write results to a reprocess chunk (offset from original chunks)
    const reprocessChunkIndex = meta.extraction.totalChunks + 1;
    await writeExtractionChunk(id, reprocessChunkIndex, results);

    const successCount = results.filter((r) => r.success).length;

    return NextResponse.json({
      reprocessingCount: urlsToReprocess.length,
      successCount,
      failCount: urlsToReprocess.length - successCount,
    });
  } catch (err) {
    console.error(`[reprocess] Failed:`, err);
    return NextResponse.json(
      { error: "Failed to extract" },
      { status: 502 }
    );
  }
}
