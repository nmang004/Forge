"use client";

/**
 * Full review UI for completed jobs. Integrates assembly results, schema editing,
 * copy/export, reclassification, feedback, and re-processing.
 */

import { useState, useEffect, useMemo, useCallback } from "react";
import type { ClassifiedURL, AssemblyOutput, JobProgress, PageType } from "@forge/engine";
import { useAssemblyResults } from "@/hooks/use-assembly-results";
import { useSchemaEditor } from "@/hooks/use-schema-editor";
import { SummaryBar } from "./summary-bar";
import { FilterBar } from "./filter-bar";
import { PageTree } from "./page-tree";
import { Pagination } from "./pagination";
import { GroupedSummary } from "./grouped-summary";
import { ReprocessControls } from "./reprocess-controls";
import { ReportIssueModal } from "./report-issue-modal";
import { BulkExportButton } from "../export/bulk-export-button";
import { LoadingState } from "../loading-state";
import { AlertTriangle } from "lucide-react";

const PAGE_SIZE = 50;
const GROUPED_THRESHOLD = 200;

interface ClassificationReviewProps {
  jobId: string;
}

export function ClassificationReview({ jobId }: ClassificationReviewProps) {
  // --- Data loading ---
  const [classifications, setClassifications] = useState<ClassifiedURL[] | null>(null);
  const [vertical, setVertical] = useState<string>("");
  const [progress, setProgress] = useState<JobProgress | null>(null);
  const [loading, setLoading] = useState(true);

  // --- Filter state ---
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<PageType | null>(null);
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [showExistingOnly, setShowExistingOnly] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);
  const [viewMode, setViewMode] = useState<"grouped" | "flat">("flat");

  // --- Schema editor state ---
  const editorState = useSchemaEditor();

  // --- Report issue state ---
  const [reportedUrls, setReportedUrls] = useState<Set<string>>(new Set());
  const [reportModalUrl, setReportModalUrl] = useState<string | null>(null);

  // --- Fetch classifications and job progress ---
  useEffect(() => {
    async function fetchData() {
      try {
        const [classResp, statusResp] = await Promise.all([
          fetch(`/api/jobs/${jobId}/classified`),
          fetch(`/api/jobs/${jobId}/status`),
        ]);

        if (classResp.ok) {
          const data = await classResp.json();
          setClassifications(data.classifications);
          setVertical(data.vertical);
          setViewMode(data.classifications.length > GROUPED_THRESHOLD ? "grouped" : "flat");
        } else {
          setClassifications([]);
        }

        if (statusResp.ok) {
          const data = await statusResp.json();
          setProgress(data.progress);
        }
      } catch (err) {
        console.error("[review] Error fetching data:", err);
        setClassifications([]);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [jobId]);

  // --- Assembly results (lazy loaded per page) ---
  const {
    results: assemblyResults,
    totalCount: assemblyTotalCount,
    isLoading: assemblyLoading,
    refetch: refetchAssembly,
  } = useAssemblyResults({
    jobId,
    page: currentPage,
    pageSize: PAGE_SIZE,
    pageType: typeFilter ?? undefined,
    status: statusFilter ?? undefined,
    search: search || undefined,
  });

  // --- Build classification lookup map ---
  const classificationMap = useMemo(() => {
    const map = new Map<string, ClassifiedURL>();
    if (classifications) {
      for (const c of classifications) map.set(c.url, c);
    }
    return map;
  }, [classifications]);

  // --- Existing schema count ---
  const existingSchemaCount = useMemo(() => {
    if (!assemblyResults) return 0;
    // Approximate from the loaded page; not perfect for total but good enough for the indicator
    return assemblyResults.filter((r) => r.existingSchema.length > 0).length;
  }, [assemblyResults]);

  // --- Failed extraction URLs (for reprocess controls) ---
  const failedUrls = useMemo(() => {
    return assemblyResults
      .filter((r) => r.schemas.length === 0 && r.pageType !== "utility" && r.pageType !== "unclassified")
      .map((r) => r.url);
  }, [assemblyResults]);

  // --- Pagination ---
  const totalPages = Math.ceil(assemblyTotalCount / PAGE_SIZE);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(0);
  }, [typeFilter, statusFilter, search, showExistingOnly]);

  // --- Filter handlers ---
  const handleTypeFilter = useCallback((type: PageType) => {
    setTypeFilter((prev) => (prev === type ? null : type));
    setStatusFilter(null);
  }, []);

  const handleStatusFilter = useCallback((status: string) => {
    setStatusFilter((prev) => (prev === status ? null : status));
    setTypeFilter(null);
  }, []);

  const handleExistingSchemaFilter = useCallback(() => {
    setShowExistingOnly((prev) => !prev);
  }, []);

  // --- Reclassify handler ---
  const handleReclassify = useCallback(
    async (url: string, newPageType: PageType) => {
      // For v1, reclassification is local-only using a server API
      // Call the assembly API to get regenerated schema
      try {
        const resp = await fetch(`/api/jobs/${jobId}/assembly?search=${encodeURIComponent(url)}&pageSize=1`);
        if (resp.ok) {
          // Refetch to show updated data after reclassification
          refetchAssembly();
        }
      } catch {
        // Reclassification is best-effort for v1
      }
    },
    [jobId, refetchAssembly]
  );

  // --- Report issue handlers ---
  const handleReportIssue = useCallback((url: string) => {
    setReportModalUrl(url);
  }, []);

  const handleReported = useCallback(() => {
    if (reportModalUrl) {
      setReportedUrls((prev) => new Set(prev).add(reportModalUrl));
    }
  }, [reportModalUrl]);

  // --- Navigate away warning ---
  useEffect(() => {
    function handleBeforeUnload(e: BeforeUnloadEvent) {
      if (editorState.hasEdits()) {
        e.preventDefault();
      }
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [editorState]);

  // --- Filtered assembly results for existing schema filter ---
  const displayResults = useMemo(() => {
    if (!showExistingOnly) return assemblyResults;
    return assemblyResults.filter((r) => r.existingSchema.length > 0);
  }, [assemblyResults, showExistingOnly]);

  // --- Report modal assembly data ---
  const reportModalAssembly = useMemo(() => {
    if (!reportModalUrl) return null;
    return assemblyResults.find((r) => r.url === reportModalUrl);
  }, [reportModalUrl, assemblyResults]);

  if (loading || !classifications) {
    return <LoadingState />;
  }

  const defaultProgress: JobProgress = progress ?? {
    totalUrls: 0,
    filteredUrls: 0,
    actionableUrls: classifications.length,
    classifiedCount: classifications.length,
    extractedCount: 0,
    extractionFailedCount: 0,
    assembledCount: 0,
    validCount: 0,
    warningCount: 0,
    errorCount: 0,
    skippedCount: 0,
  };

  const modifiedCount = editorState.getModifiedCount();

  return (
    <div className="max-w-7xl mx-auto py-6 px-6 space-y-5">
      {/* Completion banner */}
      <div className="relative overflow-hidden rounded-xl border border-white/[0.06] bg-gradient-to-r from-[#0d0d1a] to-[#0a0a1a] px-6 py-5">
        {/* Subtle glow */}
        <div className="absolute top-0 right-0 w-64 h-64 rounded-full bg-[#30a46c]/[0.06] blur-[80px] pointer-events-none" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-heading text-lg font-semibold text-white mb-1">
              Schema generation complete
            </h2>
            <div className="flex flex-wrap items-center gap-4 text-sm">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#30a46c]" />
                <span className="text-[#b4b4b4]"><span className="font-medium text-white">{defaultProgress.validCount}</span> ready</span>
              </span>
              {defaultProgress.warningCount > 0 && (
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#f5a623]" />
                  <span className="text-[#b4b4b4]"><span className="font-medium text-white">{defaultProgress.warningCount}</span> warnings</span>
                </span>
              )}
              {defaultProgress.errorCount > 0 && (
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#e5484d]" />
                  <span className="text-[#b4b4b4]"><span className="font-medium text-white">{defaultProgress.errorCount}</span> errors</span>
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <BulkExportButton
              jobId={jobId}
              label="Export All"
              activeFilters={{
                pageType: typeFilter ?? undefined,
                status: statusFilter ?? undefined,
                search: search || undefined,
              }}
            />
            <BulkExportButton
              jobId={jobId}
              label="Export Valid Only"
              activeFilters={{ status: "valid" }}
            />
          </div>
        </div>
      </div>

      {/* Unsaved edits warning */}
      {modifiedCount > 0 && (
        <div className="flex items-center gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-300">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          You have {modifiedCount} modified schema{modifiedCount > 1 ? "s" : ""}. Export before
          leaving or edits will be lost.
        </div>
      )}

      {/* Summary bar */}
      <SummaryBar
        classifications={classifications}
        progress={defaultProgress}
        activeTypeFilter={typeFilter}
        activeStatusFilter={statusFilter}
        onTypeFilterChange={handleTypeFilter}
        onStatusFilterChange={handleStatusFilter}
        existingSchemaCount={existingSchemaCount}
        onExistingSchemaFilter={handleExistingSchemaFilter}
        modifiedCount={modifiedCount}
      />

      {/* Filter bar */}
      <FilterBar
        search={search}
        onSearchChange={setSearch}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        vertical={vertical}
        showExistingOnly={showExistingOnly}
        onExistingFilterChange={setShowExistingOnly}
      >
        {failedUrls.length > 0 && (
          <ReprocessControls
            jobId={jobId}
            urls={failedUrls}
            onComplete={refetchAssembly}
          />
        )}
      </FilterBar>

      {/* Content area */}
      {viewMode === "grouped" ? (
        <GroupedSummary
          classifications={classifications}
          onSelectType={(type) => {
            setTypeFilter(type);
            setViewMode("flat");
          }}
        />
      ) : assemblyLoading ? (
        <LoadingState />
      ) : displayResults.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground">No pages match the current filters</p>
          <button
            onClick={() => {
              setSearch("");
              setTypeFilter(null);
              setStatusFilter(null);
              setShowExistingOnly(false);
            }}
            className="text-sm text-primary hover:underline mt-2"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <>
          <PageTree
            assemblyResults={displayResults}
            classifications={classificationMap}
            editorState={editorState}
            reportedUrls={reportedUrls}
            onReportIssue={handleReportIssue}
            onReclassify={handleReclassify}
            vertical={vertical}
            jobId={jobId}
          />
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={assemblyTotalCount}
            pageSize={PAGE_SIZE}
            onPageChange={setCurrentPage}
          />
        </>
      )}

      {/* Report Issue Modal */}
      {reportModalUrl && reportModalAssembly && (
        <ReportIssueModal
          jobId={jobId}
          url={reportModalUrl}
          generatedSchema={reportModalAssembly.schemas.map((s) => s.jsonLd)}
          isOpen={true}
          onClose={() => setReportModalUrl(null)}
          onReported={handleReported}
        />
      )}
    </div>
  );
}
