/**
 * GET /api/jobs/{id}/status — Poll current job phase and progress.
 * Reads only the meta blob (< 5KB). Target response time: < 100ms.
 */

import { NextResponse } from "next/server";
import { readJobMeta } from "@/lib/blob-client";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const meta = await readJobMeta(id);
  if (!meta) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  return NextResponse.json({
    jobId: meta.jobId,
    phase: meta.phase,
    progress: meta.progress,
    startedAt: meta.startedAt,
    updatedAt: meta.updatedAt,
    completedAt: meta.completedAt,
    error: meta.error,
    filteringSummary: meta.filteringSummary,
    extraction: {
      totalChunks: meta.extraction.totalChunks,
      completedChunks: meta.extraction.completedChunks,
    },
  });
}
