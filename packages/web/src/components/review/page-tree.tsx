"use client";

/**
 * Renders a paginated list of assembly results as expandable PageRow components.
 * Only one row can be expanded at a time.
 */

import { useState, useEffect, useRef, useCallback } from "react";
import type { AssemblyOutput, ClassifiedURL } from "@forge/engine";
import type { UseSchemaEditorReturn } from "@/hooks/use-schema-editor";
import { PageRow } from "./page-row";
import { SchemaDetail } from "./schema-detail";

interface PageTreeProps {
  assemblyResults: AssemblyOutput[];
  classifications: Map<string, ClassifiedURL>;
  editorState: UseSchemaEditorReturn;
  reportedUrls: Set<string>;
  onReportIssue: (url: string) => void;
  onReclassify: (url: string, newPageType: import("@forge/engine").PageType) => void;
  vertical: string;
  jobId: string;
}

export function PageTree({
  assemblyResults,
  classifications,
  editorState,
  reportedUrls,
  onReportIssue,
  onReclassify,
  vertical,
  jobId,
}: PageTreeProps) {
  const [expandedUrl, setExpandedUrl] = useState<string | null>(null);
  const expandedRef = useRef<HTMLDivElement>(null);

  const handleToggle = useCallback(
    (url: string) => {
      setExpandedUrl((prev) => (prev === url ? null : url));
    },
    []
  );

  // Scroll expanded row into view
  useEffect(() => {
    if (expandedUrl && expandedRef.current) {
      expandedRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [expandedUrl]);

  // Keyboard navigation
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && expandedUrl) {
        setExpandedUrl(null);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [expandedUrl]);

  return (
    <div className="border border-white/[0.06] rounded-xl bg-[#0a0a1a] divide-y divide-white/[0.04] overflow-hidden">
      {assemblyResults.map((assembly) => {
        const classification = classifications.get(assembly.url);
        const isExpanded = expandedUrl === assembly.url;
        const urlEdits = editorState.edits.get(assembly.url);
        const isModified = urlEdits?.some((e) => e?.isModified) ?? false;

        return (
          <div key={assembly.url}>
            <PageRow
              assembly={assembly}
              confidence={classification?.confidence ?? 0}
              method={classification?.method ?? "regex"}
              isExpanded={isExpanded}
              isModified={isModified}
              isReported={reportedUrls.has(assembly.url)}
              onToggle={() => handleToggle(assembly.url)}
            />
            {isExpanded && (
              <div
                ref={expandedRef}
                className="animate-in slide-in-from-top-2 duration-200"
              >
                <SchemaDetail
                  assemblyOutput={assembly}
                  editorState={editorState}
                  onReclassify={onReclassify}
                  onReportIssue={onReportIssue}
                  vertical={vertical}
                  jobId={jobId}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
