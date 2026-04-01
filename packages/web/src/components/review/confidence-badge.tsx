"use client";

/** Confidence score display with color-coded percentage. */

import { Badge } from "@/components/ui/badge";

interface ConfidenceBadgeProps {
  confidence: number;
}

export function ConfidenceBadge({ confidence }: ConfidenceBadgeProps) {
  const pct = Math.round(confidence * 100);

  let colorClass = "text-emerald-400";
  if (confidence < 0.5) {
    colorClass = "text-red-400";
  } else if (confidence < 0.8) {
    colorClass = "text-amber-400";
  }

  if (confidence === 0) {
    return (
      <Badge variant="outline" className="text-xs text-muted-foreground shrink-0">
        —
      </Badge>
    );
  }

  return (
    <Badge variant="outline" className={`text-xs shrink-0 tabular-nums ${colorClass}`}>
      {pct}%
    </Badge>
  );
}
