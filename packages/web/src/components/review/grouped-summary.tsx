"use client";

/** Grouped summary view showing page types as cards with counts and examples. Default for 200+ pages. */

import type { ClassifiedURL } from "@forge/engine";
import { PageType } from "@forge/engine";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { pageTypeBadgeClass, pageTypeLabel } from "@/lib/page-type-colors";

interface GroupedSummaryProps {
  classifications: ClassifiedURL[];
  onSelectType: (type: PageType) => void;
}

export function GroupedSummary({ classifications, onSelectType }: GroupedSummaryProps) {
  const groups: Record<string, ClassifiedURL[]> = {};
  for (const c of classifications) {
    if (!groups[c.pageType]) groups[c.pageType] = [];
    groups[c.pageType].push(c);
  }

  const sortedTypes = Object.entries(groups).sort(
    (a, b) => b[1].length - a[1].length
  );

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {sortedTypes.map(([type, items]) => {
        const pageType = type as PageType;
        const high = items.filter((c) => c.confidence >= 0.8).length;
        const medium = items.filter(
          (c) => c.confidence >= 0.5 && c.confidence < 0.8
        ).length;
        const low = items.filter(
          (c) => c.confidence > 0 && c.confidence < 0.5
        ).length;

        return (
          <Card key={type} className="bg-[#0a0a1a] border-white/[0.06] hover:border-white/[0.12] transition-all duration-200">
            <CardContent className="py-4 px-4 space-y-3">
              <div className="flex items-center justify-between">
                <Badge
                  variant="outline"
                  className={`text-xs ${pageTypeBadgeClass[pageType]}`}
                >
                  {pageTypeLabel(pageType)}
                </Badge>
                <span className="text-lg font-semibold tabular-nums">
                  {items.length}
                </span>
              </div>

              <div className="text-xs text-muted-foreground space-y-0.5">
                {items.slice(0, 3).map((c) => (
                  <p key={c.url} className="truncate font-mono">
                    {new URL(c.url).pathname}
                  </p>
                ))}
                {items.length > 3 && (
                  <p className="text-muted-foreground/60">
                    +{items.length - 3} more
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between">
                <div className="flex gap-2 text-xs">
                  {high > 0 && <span className="text-emerald-400">{high} high</span>}
                  {medium > 0 && <span className="text-amber-400">{medium} med</span>}
                  {low > 0 && <span className="text-red-400">{low} low</span>}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs h-7"
                  onClick={() => onSelectType(pageType)}
                >
                  View all
                </Button>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
