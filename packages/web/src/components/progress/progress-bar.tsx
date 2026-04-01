"use client";

/** Progress bar showing completion within the current phase. */

import type { JobPhase, JobProgress } from "@forge/engine";
import { Progress } from "@/components/ui/progress";

interface ProgressBarProps {
  phase: JobPhase;
  progress: JobProgress;
}

export function ProgressBar({ phase, progress }: ProgressBarProps) {
  let value: number | null = null;
  let label = "";

  switch (phase) {
    case "discovery":
      label = "Discovering URLs...";
      // Indeterminate — don't set value
      break;
    case "classification":
      if (progress.actionableUrls > 0) {
        value = Math.round(
          (progress.classifiedCount / progress.actionableUrls) * 100
        );
        label = `Classifying URLs... ${progress.classifiedCount} / ${progress.actionableUrls}`;
      } else {
        label = "Classifying URLs...";
      }
      break;
    case "extraction":
      if (progress.actionableUrls > 0) {
        value = Math.round(
          (progress.extractedCount / progress.actionableUrls) * 100
        );
        label = `Extracting content... ${progress.extractedCount} / ${progress.actionableUrls}`;
      }
      break;
    case "assembly":
      label = "Assembling schema...";
      break;
    case "validation":
      label = "Validating schema...";
      break;
    case "complete":
      value = 100;
      label = "Complete";
      break;
    default:
      break;
  }

  return (
    <div className="space-y-2">
      <Progress
        value={value}
        className={`h-2 ${value === null ? "animate-pulse" : ""}`}
      />
      <p className="text-xs text-muted-foreground text-center">{label}</p>
    </div>
  );
}
