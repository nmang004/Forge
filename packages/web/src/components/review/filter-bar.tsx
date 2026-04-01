"use client";

/**
 * Filter bar with search, confidence filter, existing schema filter, and view mode toggle.
 * Extended in Build 7 to support assembly-level filtering.
 */

import { Search, LayoutGrid, List, Filter } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface FilterBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  viewMode: "grouped" | "flat";
  onViewModeChange: (mode: "grouped" | "flat") => void;
  vertical: string;
  showExistingOnly?: boolean;
  onExistingFilterChange?: (show: boolean) => void;
  children?: React.ReactNode;
}

export function FilterBar({
  search,
  onSearchChange,
  viewMode,
  onViewModeChange,
  showExistingOnly,
  onExistingFilterChange,
  children,
}: FilterBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="relative flex-1 max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Search URLs..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-9 h-9 text-sm"
        />
      </div>

      {onExistingFilterChange && (
        <Button
          variant={showExistingOnly ? "default" : "outline"}
          size="sm"
          onClick={() => onExistingFilterChange(!showExistingOnly)}
          className="h-9 text-xs"
        >
          <Filter className="h-3.5 w-3.5 mr-1" />
          Existing Schema
        </Button>
      )}

      {/* Slot for additional controls (e.g., ReprocessControls) */}
      {children}

      <div className="flex border border-white/[0.08] rounded-full ml-auto overflow-hidden">
        <button
          onClick={() => onViewModeChange("grouped")}
          className={`h-8 px-3 transition-colors ${
            viewMode === "grouped"
              ? "bg-white/[0.1] text-white"
              : "text-[#888] hover:bg-white/[0.04]"
          }`}
        >
          <LayoutGrid className="h-4 w-4" />
        </button>
        <button
          onClick={() => onViewModeChange("flat")}
          className={`h-8 px-3 transition-colors ${
            viewMode === "flat"
              ? "bg-white/[0.1] text-white"
              : "text-[#888] hover:bg-white/[0.04]"
          }`}
        >
          <List className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
