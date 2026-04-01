"use client";

/**
 * Polls GET /api/jobs/{id}/status with adaptive backoff.
 * Starts at 2s intervals, backs off to 5s after 30s elapsed.
 * Stops polling when phase is "complete" or "failed".
 */

import { useState, useEffect, useRef, useCallback } from "react";
import type { JobPhase, JobProgress, FilteringSummary } from "@forge/engine";

export interface JobStatusResponse {
  jobId: string;
  phase: JobPhase;
  progress: JobProgress;
  startedAt: string;
  updatedAt: string;
  completedAt?: string;
  error?: string;
  filteringSummary?: FilteringSummary;
}

export interface UseJobPollingResult {
  status: JobStatusResponse | null;
  loading: boolean;
  error: string | null;
  notFound: boolean;
}

const INITIAL_INTERVAL = 2000;
const BACKOFF_INTERVAL = 5000;
const BACKOFF_AFTER_MS = 30000;

const TERMINAL_PHASES = new Set<string>(["complete", "failed"]);

export function useJobPolling(jobId: string): UseJobPollingResult {
  const [status, setStatus] = useState<JobStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const startTimeRef = useRef(Date.now());
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stoppedRef = useRef(false);

  const poll = useCallback(async () => {
    if (stoppedRef.current) return;

    try {
      const resp = await fetch(`/api/jobs/${jobId}/status`);

      if (resp.status === 404) {
        setNotFound(true);
        setLoading(false);
        stoppedRef.current = true;
        return;
      }

      if (!resp.ok) {
        setError(`Status poll returned ${resp.status}`);
        // Keep polling on transient errors
      } else {
        const data: JobStatusResponse = await resp.json();
        setStatus(data);
        setError(null);
        setLoading(false);

        if (TERMINAL_PHASES.has(data.phase)) {
          stoppedRef.current = true;
          return;
        }
      }
    } catch {
      setError("Network error — retrying...");
    }

    // Schedule next poll with adaptive backoff
    if (!stoppedRef.current) {
      const elapsed = Date.now() - startTimeRef.current;
      const interval = elapsed > BACKOFF_AFTER_MS ? BACKOFF_INTERVAL : INITIAL_INTERVAL;
      timerRef.current = setTimeout(poll, interval);
    }
  }, [jobId]);

  useEffect(() => {
    stoppedRef.current = false;
    startTimeRef.current = Date.now();
    setLoading(true);
    setNotFound(false);
    setError(null);
    setStatus(null);

    poll();

    return () => {
      stoppedRef.current = true;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [jobId, poll]);

  return { status, loading, error, notFound };
}
