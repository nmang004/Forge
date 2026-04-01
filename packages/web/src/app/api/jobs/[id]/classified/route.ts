/**
 * GET /api/jobs/{id}/classified — Fetch classification results.
 * Returns the classified URL tree for the review UI.
 */

import { NextResponse } from "next/server";
import { readJobMeta, readClassifications } from "@/lib/blob-client";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  let meta;
  try {
    meta = await readJobMeta(id);
  } catch (err) {
    console.error(`[classified] Failed to read meta for job ${id}:`, err);
    return NextResponse.json({ error: "Failed to read job" }, { status: 500 });
  }

  if (!meta) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  let classifications;
  try {
    classifications = await readClassifications(id);
  } catch (err) {
    console.error(`[classified] Failed to read classifications for job ${id}:`, err);
    return NextResponse.json({ error: "Failed to read classifications" }, { status: 500 });
  }

  if (!classifications) {
    console.error(`[classified] Classifications blob is null for job ${id}, phase: ${meta.phase}`);
    return NextResponse.json(
      { error: "Classifications not yet available" },
      { status: 404 }
    );
  }

  console.log(`[classified] Returning ${classifications.length} classifications for job ${id}`);

  return NextResponse.json({
    classifications,
    vertical: meta.vertical,
  });
}
