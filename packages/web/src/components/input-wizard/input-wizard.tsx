"use client";

/** Main input form orchestrator. Manages all form state, validates, and submits to POST /api/jobs. */

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import { DEFAULT_EXCLUSION_PATTERNS } from "@forge/engine";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DomainInput } from "./domain-input";
import { OptionsPanel } from "./options-panel";
import { ExclusionEditor } from "./exclusion-editor";

export function InputWizard() {
  const router = useRouter();

  const [domain, setDomain] = useState("");
  const [vertical, setVertical] = useState("auto_detect");
  const [browserRendering, setBrowserRendering] = useState(false);
  const [llmEnrichment, setLlmEnrichment] = useState(true);
  const [exclusionPatterns, setExclusionPatterns] = useState<string[]>([
    ...DEFAULT_EXCLUSION_PATTERNS,
  ]);

  const [submitting, setSubmitting] = useState(false);
  const [domainError, setDomainError] = useState("");
  const [submitError, setSubmitError] = useState("");

  function validateDomain(): boolean {
    const trimmed = domain.trim();
    if (!trimmed) {
      setDomainError("Domain is required");
      return false;
    }
    if (!trimmed.includes(".")) {
      setDomainError("Please enter a valid domain (e.g., example.com)");
      return false;
    }
    setDomainError("");
    return true;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validateDomain()) return;

    setSubmitting(true);
    setSubmitError("");

    try {
      const resp = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          domain: domain.trim(),
          vertical: vertical === "auto_detect" ? undefined : vertical,
          browserRendering,
          llmEnrichment,
          exclusionPatterns,
        }),
      });

      if (!resp.ok) {
        const data = await resp.json();
        setSubmitError(data.error || `Server returned ${resp.status}`);
        return;
      }

      const { jobId } = await resp.json();

      try {
        const recent = JSON.parse(
          localStorage.getItem("forge-recent-jobs") || "[]"
        );
        recent.unshift({
          id: jobId,
          domain: domain.trim(),
          createdAt: new Date().toISOString(),
        });
        localStorage.setItem(
          "forge-recent-jobs",
          JSON.stringify(recent.slice(0, 20))
        );
      } catch {
        /* localStorage may be unavailable */
      }

      router.push(`/jobs/${jobId}`);
    } catch {
      setSubmitError("Failed to connect to server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="text-lg">New Job</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="flex gap-2">
            <div className="flex-1">
              <DomainInput
                value={domain}
                onChange={(v) => {
                  setDomain(v);
                  if (domainError) setDomainError("");
                }}
                error={domainError}
                disabled={submitting}
              />
            </div>
            <Button
              type="submit"
              disabled={submitting}
              size="xl"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  Generate
                  <ArrowRight className="h-4 w-4 ml-1" />
                </>
              )}
            </Button>
          </div>

          {submitError && (
            <p className="text-sm text-destructive">{submitError}</p>
          )}

          <div className="space-y-2 pt-2 border-t border-border">
            <OptionsPanel
              vertical={vertical}
              onVerticalChange={setVertical}
              browserRendering={browserRendering}
              onBrowserRenderingChange={setBrowserRendering}
              llmEnrichment={llmEnrichment}
              onLlmEnrichmentChange={setLlmEnrichment}
            />
            <ExclusionEditor
              patterns={exclusionPatterns}
              onPatternsChange={setExclusionPatterns}
            />
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
