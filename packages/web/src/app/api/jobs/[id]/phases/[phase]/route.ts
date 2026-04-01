/**
 * Internal phase execution route.
 * Protected by x-forge-internal header — not part of the public API.
 * Each phase runs as its own serverless invocation with a separate timeout clock.
 */

import { type NextRequest, NextResponse } from "next/server";
import { executePhase } from "@/lib/orchestrator";
import type { JobPhase } from "@forge/engine";

// 300s for extraction (synchronous Worker calls + self-relay), 60s for other phases.
// Vercel Pro plan supports up to 300s.
export const maxDuration = 300;

const VALID_PHASES = new Set<string>([
  "discovery",
  "classification",
  "extraction",
  "assembly",
  "validation",
]);

export async function POST(
  request: NextRequest,
  context: { params: Promise<Record<string, string>> }
) {
  const { id, phase } = await context.params as { id: string; phase: string };

  // Verify internal caller
  const secret = process.env.INTERNAL_SECRET;
  if (!secret) {
    console.error("[phase-route] INTERNAL_SECRET is not configured");
    return NextResponse.json({ error: "Server misconfigured" }, { status: 500 });
  }
  const providedSecret = request.headers.get("x-forge-internal");
  if (providedSecret !== secret) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // Validate phase
  if (!VALID_PHASES.has(phase)) {
    return NextResponse.json(
      { error: `Invalid phase: ${phase}` },
      { status: 400 }
    );
  }

  try {
    await executePhase(id, phase as JobPhase);
    return NextResponse.json({ triggered: true, phase });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[phase-route] Phase ${phase} failed for job ${id}:`, message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
