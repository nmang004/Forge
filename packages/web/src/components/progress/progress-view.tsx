"use client";

/** Progress view shown while a job is actively processing. */

import type { JobStatusResponse } from "@/hooks/use-job-polling";
import { Card, CardContent } from "@/components/ui/card";
import { PhaseIndicator } from "./phase-indicator";
import { ProgressBar } from "./progress-bar";
import { StatsDisplay } from "./stats-display";
import { EtaDisplay } from "./eta-display";
import { FilteringSummary } from "../input-wizard/filtering-summary";

interface ProgressViewProps {
  status: JobStatusResponse;
}

export function ProgressView({ status }: ProgressViewProps) {
  return (
    <div className="max-w-3xl mx-auto py-12 px-6 space-y-6">
      <Card className="bg-[#0a0a1a] border-white/[0.06]">
        <CardContent className="py-8 space-y-6">
          <PhaseIndicator currentPhase={status.phase} />
          <ProgressBar phase={status.phase} progress={status.progress} />
          {status.progress.totalUrls > 0 && (
            <StatsDisplay progress={status.progress} />
          )}
          <EtaDisplay startedAt={status.startedAt} />
        </CardContent>
      </Card>
      <FilteringSummary summary={status.filteringSummary} />
    </div>
  );
}
