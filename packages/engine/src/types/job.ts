import type { Vertical } from "./classification.js";

export type JobPhase =
  | "discovery"
  | "classification"
  | "extraction"
  | "assembly"
  | "validation"
  | "complete"
  | "failed";

export interface JobProgress {
  totalUrls: number;
  filteredUrls: number;
  actionableUrls: number;
  classifiedCount: number;
  extractedCount: number;
  extractionFailedCount: number;
  assembledCount: number;
  validCount: number;
  warningCount: number;
  errorCount: number;
  skippedCount: number;
}

export interface FilteringSummary {
  totalFound: number;
  excludedByPattern: Record<string, number>;
  actionable: number;
}

export interface JobMeta {
  jobId: string;
  phase: JobPhase;
  progress: JobProgress;
  domain: string;
  vertical: Vertical;
  startedAt: string;
  updatedAt: string;
  completedAt?: string;
  error?: string;
  filteringSummary?: FilteringSummary;
  config: {
    exclusionPatterns: string[];
    browserRendering: boolean;
    llmEnrichment: boolean;
    notifyOnComplete: boolean;
    slackChannel?: string;
  };
  extraction: {
    totalChunks: number;
    completedChunks: number;
    chunkSize: number;
  };
}
