/**
 * GET /api/jobs/{id}/assembly — Fetch assembly results with filtering and pagination.
 */

import { NextResponse } from "next/server";
import { readJobMeta, readAssemblyResults } from "@/lib/blob-client";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const meta = await readJobMeta(id);
  if (!meta) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  const results = await readAssemblyResults(id);
  if (!results) {
    return NextResponse.json(
      { error: "Assembly results not yet available" },
      { status: 404 }
    );
  }

  // Apply filters from query params
  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get("page") ?? "0", 10);
  const pageSize = Math.min(parseInt(searchParams.get("pageSize") ?? "50", 10), 100);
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

  const totalCount = filtered.length;
  const paginated = filtered.slice(page * pageSize, (page + 1) * pageSize);

  return NextResponse.json({
    totalCount,
    page,
    pageSize,
    results: paginated,
  });
}
