"use client";

/** Horizontal step indicator showing pipeline phases with current/completed/future states. */

import type { JobPhase } from "@forge/engine";
import { Check } from "lucide-react";

const PHASES: { key: JobPhase; label: string }[] = [
  { key: "discovery", label: "Discovery" },
  { key: "classification", label: "Classification" },
  { key: "extraction", label: "Extraction" },
  { key: "assembly", label: "Assembly" },
  { key: "validation", label: "Validation" },
];

const PHASE_ORDER = PHASES.map((p) => p.key);

interface PhaseIndicatorProps {
  currentPhase: JobPhase;
}

export function PhaseIndicator({ currentPhase }: PhaseIndicatorProps) {
  const currentIdx = PHASE_ORDER.indexOf(currentPhase);
  // "complete" means all phases done
  const isComplete = currentPhase === "complete";

  return (
    <div className="flex items-center justify-between w-full max-w-xl mx-auto">
      {PHASES.map((phase, i) => {
        const isCompleted = isComplete || i < currentIdx;
        const isCurrent = !isComplete && i === currentIdx;
        const isFuture = !isComplete && i > currentIdx;

        return (
          <div key={phase.key} className="flex items-center flex-1 last:flex-none">
            <div className="flex flex-col items-center gap-1">
              <div
                className={`
                  w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium border-2 transition-all
                  ${isCompleted ? "bg-emerald-500 border-emerald-500 text-white" : ""}
                  ${isCurrent ? "bg-primary border-primary text-primary-foreground animate-pulse" : ""}
                  ${isFuture ? "bg-muted border-border text-muted-foreground" : ""}
                `}
              >
                {isCompleted ? <Check className="h-4 w-4" /> : i + 1}
              </div>
              <span
                className={`text-xs ${
                  isCurrent
                    ? "text-foreground font-medium"
                    : "text-muted-foreground"
                }`}
              >
                {phase.label}
              </span>
            </div>
            {i < PHASES.length - 1 && (
              <div
                className={`h-px flex-1 mx-2 mt-[-1.25rem] ${
                  isCompleted ? "bg-emerald-500" : "bg-border"
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
