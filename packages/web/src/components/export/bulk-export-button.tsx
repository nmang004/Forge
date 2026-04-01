"use client";

/**
 * Triggers bulk ZIP export of all schema files.
 * Shows loading spinner while generating.
 */

import { useState, useCallback } from "react";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface BulkExportButtonProps {
  jobId: string;
  label?: string;
  activeFilters?: {
    pageType?: string;
    status?: string;
    search?: string;
  };
}

export function BulkExportButton({
  jobId,
  label = "Export ZIP",
  activeFilters,
}: BulkExportButtonProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const handleExport = useCallback(async () => {
    setLoading(true);
    setError(false);

    try {
      const params = new URLSearchParams();
      if (activeFilters?.pageType) params.set("pageType", activeFilters.pageType);
      if (activeFilters?.status) params.set("status", activeFilters.status);
      if (activeFilters?.search) params.set("search", activeFilters.search);

      const query = params.toString();
      const url = `/api/jobs/${jobId}/export${query ? `?${query}` : ""}`;

      const res = await fetch(url);
      if (!res.ok) throw new Error("Export failed");

      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = `forge-export-${jobId}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    } catch {
      setError(true);
      setTimeout(() => setError(false), 3000);
    } finally {
      setLoading(false);
    }
  }, [jobId, activeFilters]);

  return (
    <Button variant="default" onClick={handleExport} disabled={loading}>
      {loading ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Exporting...
        </>
      ) : error ? (
        <>
          <Download className="mr-2 h-4 w-4" />
          Export failed
        </>
      ) : (
        <>
          <Download className="mr-2 h-4 w-4" />
          {label}
        </>
      )}
    </Button>
  );
}
