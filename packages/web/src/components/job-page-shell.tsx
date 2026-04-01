"use client";

/** Job page shell that polls status and renders the appropriate view based on phase. */

import { useJobPolling } from "@/hooks/use-job-polling";
import { LoadingState } from "./loading-state";
import { NotFoundState } from "./not-found-state";
import { ErrorView } from "./error-view";
import { ProgressView } from "./progress/progress-view";
import { ClassificationReview } from "./review/classification-review";

const ACTIVE_PHASES = new Set([
  "discovery",
  "classification",
  "extraction",
  "assembly",
  "validation",
]);

interface JobPageShellProps {
  jobId: string;
}

export function JobPageShell({ jobId }: JobPageShellProps) {
  const { status, loading, notFound } = useJobPolling(jobId);

  if (loading || !status) {
    return <LoadingState />;
  }

  if (notFound) {
    return <NotFoundState />;
  }

  if (status.phase === "failed") {
    return <ErrorView error={status.error} phase={status.phase} jobId={jobId} />;
  }

  if (status.phase === "complete") {
    return <ClassificationReview jobId={jobId} />;
  }

  if (ACTIVE_PHASES.has(status.phase)) {
    return <ProgressView status={status} />;
  }

  return <LoadingState />;
}
