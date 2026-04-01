/**
 * GET /api/jobs/{id}/extraction/{chunk} — Fetch extraction results for a specific chunk.
 * Used for lazy-loading in the paginated review UI.
 */

import { NextResponse } from "next/server";
import { readExtractionChunk } from "@/lib/blob-client";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; chunk: string }> }
) {
  const { id, chunk } = await params;
  const chunkIndex = parseInt(chunk, 10);

  if (isNaN(chunkIndex) || chunkIndex < 0) {
    return NextResponse.json(
      { error: "Invalid chunk index" },
      { status: 400 }
    );
  }

  const results = await readExtractionChunk(id, chunkIndex);
  if (!results) {
    return NextResponse.json(
      { error: "Chunk not found" },
      { status: 404 }
    );
  }

  return NextResponse.json({ chunkIndex, results });
}
