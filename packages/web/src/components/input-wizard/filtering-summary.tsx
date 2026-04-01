"use client";

/** Filtering summary card showing found/excluded/actionable counts after discovery. */

import type { FilteringSummary as FilteringSummaryType } from "@forge/engine";
import { Card, CardContent } from "@/components/ui/card";

interface FilteringSummaryProps {
  summary: FilteringSummaryType | undefined;
}

export function FilteringSummary({ summary }: FilteringSummaryProps) {
  if (!summary) return null;

  const excludedTotal = summary.totalFound - summary.actionable;
  const patterns = Object.entries(summary.excludedByPattern);

  return (
    <Card className="bg-muted/50">
      <CardContent className="py-3 px-4 space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span>Found <strong>{summary.totalFound.toLocaleString()}</strong> URLs in sitemap</span>
          <span className="text-muted-foreground">
            {excludedTotal.toLocaleString()} excluded
          </span>
        </div>
        {patterns.length > 0 && (
          <div className="text-xs text-muted-foreground space-y-0.5">
            {patterns.map(([pattern, count]) => (
              <div key={pattern} className="flex justify-between">
                <code className="text-xs">{pattern}</code>
                <span>{count}</span>
              </div>
            ))}
          </div>
        )}
        <p className="text-sm font-medium">
          {summary.actionable.toLocaleString()} actionable URLs
        </p>
      </CardContent>
    </Card>
  );
}
