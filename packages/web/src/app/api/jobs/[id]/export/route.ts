/**
 * GET /api/jobs/{id}/export — Generate and download a bulk ZIP export.
 * Streams a ZIP archive containing JSON-LD files and a manifest CSV.
 */

import { readJobMeta, readAssemblyResults } from "@/lib/blob-client";
import { buildExportZipStream } from "@/lib/zip-builder";

export const maxDuration = 60;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const meta = await readJobMeta(id);
  if (!meta) {
    return new Response(JSON.stringify({ error: "Job not found" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  const results = await readAssemblyResults(id);
  if (!results) {
    return new Response(
      JSON.stringify({ error: "Assembly results not yet available" }),
      { status: 404, headers: { "Content-Type": "application/json" } }
    );
  }

  // Apply filters from query params
  const { searchParams } = new URL(request.url);
  const pageTypeFilter = searchParams.get("pageType");
  const statusFilter = searchParams.get("status");
  const searchFilter = searchParams.get("search");

  let filtered = results;

  if (pageTypeFilter) {
    filtered = filtered.filter((r) => r.pageType === pageTypeFilter);
  }

  if (statusFilter) {
    filtered = filtered.filter((r) => {
      if (r.schemas.length === 0) return statusFilter === "skipped";
      const hasError = r.schemas.some((s) =>
        s.validation.issues.some((i) => i.severity === "error")
      );
      const hasWarning = r.schemas.some((s) =>
        s.validation.issues.some((i) => i.severity === "warning")
      );
      if (statusFilter === "error") return hasError;
      if (statusFilter === "warning") return hasWarning && !hasError;
      if (statusFilter === "valid") return !hasError && !hasWarning;
      return false;
    });
  }

  if (searchFilter) {
    const q = searchFilter.toLowerCase();
    filtered = filtered.filter((r) => r.url.toLowerCase().includes(q));
  }

  // Build ZIP and stream the response
  const zipStream = buildExportZipStream(id, filtered);

  // Convert Node readable to a web ReadableStream
  const webStream = new ReadableStream({
    start(controller) {
      zipStream.on("data", (chunk: Buffer) => {
        controller.enqueue(new Uint8Array(chunk));
      });
      zipStream.on("end", () => {
        controller.close();
      });
      zipStream.on("error", (err) => {
        controller.error(err);
      });
    },
    cancel() {
      zipStream.destroy();
    },
  });

  return new Response(webStream, {
    status: 200,
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="forge-export-${id}.zip"`,
    },
  });
}
