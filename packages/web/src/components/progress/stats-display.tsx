"use client";

/** Grid of real-time job statistics with brand-styled stat cards. */

import type { JobProgress } from "@forge/engine";

interface StatsDisplayProps {
  progress: JobProgress;
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4 text-center">
      <p className="text-2xl font-heading font-bold tabular-nums text-brand-gradient">
        {value.toLocaleString()}
      </p>
      <p className="text-xs text-muted-foreground mt-1">{label}</p>
    </div>
  );
}

export function StatsDisplay({ progress }: StatsDisplayProps) {
  return (
    <div className="grid grid-cols-3 gap-3">
      <Stat label="Total URLs" value={progress.totalUrls} />
      <Stat label="Filtered" value={progress.filteredUrls} />
      <Stat label="Actionable" value={progress.actionableUrls} />
    </div>
  );
}
