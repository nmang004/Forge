/**
 * POST /api/jobs — Create a new schema generation job.
 * Validates input, writes initial meta blob, and triggers the discovery phase.
 */

import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { Vertical, type JobMeta } from "@forge/engine";
import { writeJobMeta } from "@/lib/blob-client";
import { triggerNextPhase } from "@/lib/orchestrator";

function mapVertical(input?: string): Vertical {
  switch (input) {
    case "home_services":
      return Vertical.HOME_SERVICES;
    case "legal":
      return Vertical.LEGAL;
    default:
      return Vertical.UNKNOWN;
  }
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { domain } = body;

  if (!domain || typeof domain !== "string" || domain.trim().length === 0) {
    return NextResponse.json(
      { error: "domain is required and must be a non-empty string" },
      { status: 400 }
    );
  }

  // Validate exclusionPatterns if provided
  const rawPatterns = body.exclusionPatterns;
  if (rawPatterns !== undefined) {
    if (!Array.isArray(rawPatterns) || !rawPatterns.every((p) => typeof p === "string")) {
      return NextResponse.json(
        { error: "exclusionPatterns must be an array of strings" },
        { status: 400 }
      );
    }
  }

  const jobId = randomUUID();
  const now = new Date().toISOString();
  const vertical = mapVertical(body.vertical as string | undefined);

  const meta: JobMeta = {
    jobId,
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
    domain: domain.trim(),
    vertical,
    startedAt: now,
    updatedAt: now,
    config: {
      exclusionPatterns: (body.exclusionPatterns as string[]) ?? [],
      browserRendering: (body.browserRendering as boolean) ?? false,
      llmEnrichment: (body.llmEnrichment as boolean) ?? true,
      notifyOnComplete: (body.notifyOnComplete as boolean) ?? false,
      slackChannel: (body.slackChannel as string) ?? undefined,
    },
    extraction: {
      totalChunks: 0,
      completedChunks: 0,
      chunkSize: 10,
    },
  };

  try {
    await writeJobMeta(jobId, meta);
  } catch (err) {
    console.error("[jobs/POST] Failed to write job meta:", err);
    return NextResponse.json(
      { error: "Failed to create job. Please try again." },
      { status: 500 }
    );
  }

  try {
    await triggerNextPhase(jobId, "discovery");
  } catch (err) {
    console.error("[jobs/POST] Failed to trigger discovery:", err);
    // Job was created but phase trigger failed — still return the jobId
    // so the user can see the job exists (it will be stuck in "discovery")
  }

  return NextResponse.json(
    {
      jobId,
      status: "discovery",
      createdAt: now,
    },
    { status: 201 }
  );
}
