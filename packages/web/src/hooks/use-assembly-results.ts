"use client";

/**
 * Fetches assembly results from the API with filtering, pagination, and debounced search.
 * Caches results per page to avoid refetching when navigating back.
 */

import { useState, useEffect, useRef, useCallback } from "react";
import type { AssemblyOutput } from "@forge/engine";

export interface UseAssemblyResultsOptions {
  jobId: string;
  page: number;
  pageSize: number;
  pageType?: string;
  status?: string;
  search?: string;
}

export interface UseAssemblyResultsReturn {
  results: AssemblyOutput[];
  totalCount: number;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

const DEBOUNCE_MS = 300;

export function useAssemblyResults(
  options: UseAssemblyResultsOptions
): UseAssemblyResultsReturn {
  const { jobId, page, pageSize, pageType, status, search } = options;

  const [results, setResults] = useState<AssemblyOutput[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Cache: keyed by filter signature + page number
  const cacheRef = useRef<Map<string, { results: AssemblyOutput[]; totalCount: number }>>(
    new Map()
  );
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const fetchIdRef = useRef(0);

  // Build a cache key from the current filter state (excludes page)
  const filterKey = `${jobId}|${pageType ?? ""}|${status ?? ""}|${search ?? ""}`;

  // Invalidate cache when filters change
  const prevFilterKeyRef = useRef(filterKey);
  if (prevFilterKeyRef.current !== filterKey) {
    cacheRef.current.clear();
    prevFilterKeyRef.current = filterKey;
  }

  const fetchPage = useCallback(
    async (targetPage: number) => {
      const cacheKey = `${filterKey}|${targetPage}`;
      const cached = cacheRef.current.get(cacheKey);
      if (cached) {
        setResults(cached.results);
        setTotalCount(cached.totalCount);
        setIsLoading(false);
        setError(null);
        return;
      }

      // Cancel previous in-flight request
      if (abortRef.current) abortRef.current.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      const fetchId = ++fetchIdRef.current;
      setIsLoading(true);

      try {
        const params = new URLSearchParams();
        params.set("page", String(targetPage));
        params.set("pageSize", String(pageSize));
        if (pageType) params.set("pageType", pageType);
        if (status) params.set("status", status);
        if (search) params.set("search", search);

        const resp = await fetch(
          `/api/jobs/${jobId}/assembly?${params.toString()}`,
          { signal: controller.signal }
        );

        // Ignore stale responses
        if (fetchId !== fetchIdRef.current) return;

        if (!resp.ok) {
          setError(`Failed to fetch assembly results: ${resp.status}`);
          setIsLoading(false);
          return;
        }

        const data = await resp.json();
        const entry = { results: data.results, totalCount: data.totalCount };

        cacheRef.current.set(cacheKey, entry);
        setResults(entry.results);
        setTotalCount(entry.totalCount);
        setError(null);
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (fetchId !== fetchIdRef.current) return;
        setError("Network error loading assembly results");
      } finally {
        if (fetchId === fetchIdRef.current) {
          setIsLoading(false);
        }
      }
    },
    [jobId, pageSize, pageType, status, search, filterKey]
  );

  // Debounce search, fetch immediately for page/filter changes
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (search) {
      debounceRef.current = setTimeout(() => fetchPage(page), DEBOUNCE_MS);
    } else {
      fetchPage(page);
    }

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [page, fetchPage, search]);

  const refetch = useCallback(() => {
    cacheRef.current.clear();
    fetchPage(page);
  }, [fetchPage, page]);

  return { results, totalCount, isLoading, error, refetch };
}
