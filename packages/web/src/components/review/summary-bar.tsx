"use client";

/**
 * Summary bar with dual-mode display: validation status counts (default) or page type counts.
 * Each badge is clickable to toggle filtering. Active badges get a highlighted ring.
 */

import { useState } from "react";
import type { ClassifiedURL, JobProgress } from "@forge/engine";
import { PageType } from "@forge/engine";
import { Badge } from "@/components/ui/badge";
import { pageTypeBadgeClass, pageTypeLabel } from "@/lib/page-type-colors";
import { CheckCircle2, AlertTriangle, XCircle, MinusCircle } from "lucide-react";

type ViewMode = "status" | "type";

interface SummaryBarProps {
  classifications: ClassifiedURL[];
  progress: JobProgress;
  activeTypeFilter: PageType | null;
  activeStatusFilter: string | null;
  onTypeFilterChange: (type: PageType) => void;
  onStatusFilterChange: (status: string) => void;
  llmUsage?: { classifications: number; estimatedCost: number } | null;
  existingSchemaCount?: number;
  onExistingSchemaFilter?: () => void;
  modifiedCount?: number;
}

export function SummaryBar({
  classifications,
  progress,
  activeTypeFilter,
  activeStatusFilter,
  onTypeFilterChange,
  onStatusFilterChange,
  llmUsage,
  existingSchemaCount,
  onExistingSchemaFilter,
  modifiedCount,
}: SummaryBarProps) {
  const [viewMode, setViewMode] = useState<ViewMode>("status");

  // Type counts
  const typeCounts: Partial<Record<PageType, number>> = {};
  for (const c of classifications) {
    typeCounts[c.pageType] = (typeCounts[c.pageType] ?? 0) + 1;
  }
  const types = Object.values(PageType).filter((t) => (typeCounts[t] ?? 0) > 0);

  const statusBadges = [
    {
      key: "valid",
      label: "Valid",
      count: progress.validCount,
      icon: CheckCircle2,
      colorClass: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
      activeClass: "bg-emerald-500 text-white border-emerald-500",
    },
    {
      key: "warning",
      label: "Warnings",
      count: progress.warningCount,
      icon: AlertTriangle,
      colorClass: "text-amber-400 border-amber-500/30 bg-amber-500/10",
      activeClass: "bg-amber-500 text-white border-amber-500",
    },
    {
      key: "error",
      label: "Errors",
      count: progress.errorCount,
      icon: XCircle,
      colorClass: "text-red-400 border-red-500/30 bg-red-500/10",
      activeClass: "bg-red-500 text-white border-red-500",
    },
    {
      key: "skipped",
      label: "Skipped",
      count: progress.skippedCount,
      icon: MinusCircle,
      colorClass: "text-zinc-400 border-zinc-500/30 bg-zinc-500/10",
      activeClass: "bg-zinc-500 text-white border-zinc-500",
    },
  ];

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {/* Total count */}
        <span className="text-sm font-medium mr-1">
          {classifications.length.toLocaleString()} pages
        </span>

        {/* Status view */}
        {viewMode === "status" && (
          <>
            {statusBadges.map((badge) => {
              if (badge.count === 0) return null;
              const isActive = activeStatusFilter === badge.key;
              const Icon = badge.icon;
              return (
                <button key={badge.key} onClick={() => onStatusFilterChange(badge.key)}>
                  <Badge
                    variant="outline"
                    className={`cursor-pointer text-xs gap-1 ${
                      isActive ? badge.activeClass : badge.colorClass
                    } ${isActive ? "ring-2 ring-offset-1 ring-current" : ""}`}
                  >
                    <Icon className="h-3 w-3" />
                    {badge.label}: {badge.count}
                  </Badge>
                </button>
              );
            })}
          </>
        )}

        {/* Type view */}
        {viewMode === "type" &&
          types.map((type) => (
            <button key={type} onClick={() => onTypeFilterChange(type)}>
              <Badge
                variant={activeTypeFilter === type ? "default" : "outline"}
                className={`cursor-pointer text-xs ${
                  activeTypeFilter === type
                    ? "ring-2 ring-offset-1 ring-current"
                    : pageTypeBadgeClass[type]
                }`}
              >
                {pageTypeLabel(type)} ({typeCounts[type]})
              </Badge>
            </button>
          ))}

        {/* Separator + view toggle */}
        <span className="text-[#333] mx-1">|</span>
        <div className="flex border border-white/[0.08] rounded-full text-xs overflow-hidden">
          <button
            onClick={() => setViewMode("status")}
            className={`px-3 py-1 transition-colors ${
              viewMode === "status"
                ? "bg-white/[0.1] text-white"
                : "text-[#888] hover:bg-white/[0.04]"
            }`}
          >
            Status
          </button>
          <button
            onClick={() => setViewMode("type")}
            className={`px-3 py-1 transition-colors ${
              viewMode === "type"
                ? "bg-white/[0.1] text-white"
                : "text-[#888] hover:bg-white/[0.04]"
            }`}
          >
            Type
          </button>
        </div>
      </div>

      {/* Secondary indicators row */}
      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
        {llmUsage && llmUsage.classifications > 0 && (
          <span>
            AI: {llmUsage.classifications} classifications, ~${llmUsage.estimatedCost.toFixed(2)}
          </span>
        )}
        {existingSchemaCount != null && existingSchemaCount > 0 && (
          <button
            onClick={onExistingSchemaFilter}
            className="hover:text-foreground underline-offset-2 hover:underline"
          >
            {existingSchemaCount} pages with existing schema
          </button>
        )}
        {modifiedCount != null && modifiedCount > 0 && (
          <span className="text-primary">
            {modifiedCount} schema{modifiedCount > 1 ? "s" : ""} modified
          </span>
        )}
      </div>
    </div>
  );
}
