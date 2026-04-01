"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";

export function HeroInput() {
  const router = useRouter();
  const [domain, setDomain] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = domain.trim();
    if (!trimmed || !trimmed.includes(".")) {
      setError("Please enter a valid domain");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const resp = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domain: trimmed, llmEnrichment: true }),
      });

      if (!resp.ok) {
        const data = await resp.json();
        setError(data.error || `Server returned ${resp.status}`);
        return;
      }

      const { jobId } = await resp.json();

      try {
        const recent = JSON.parse(
          localStorage.getItem("forge-recent-jobs") || "[]"
        );
        recent.unshift({
          id: jobId,
          domain: trimmed,
          createdAt: new Date().toISOString(),
        });
        localStorage.setItem(
          "forge-recent-jobs",
          JSON.stringify(recent.slice(0, 20))
        );
      } catch {
        /* localStorage unavailable */
      }

      router.push(`/jobs/${jobId}`);
    } catch {
      setError("Failed to connect. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-lg mx-auto">
      {/* Glowing input container */}
      <div className="relative group">
        {/* Glow behind the input */}
        <div className="absolute -inset-0.5 bg-gradient-to-r from-[#2d8cf0] to-[#7c5cfc] rounded-full opacity-20 group-hover:opacity-35 blur-sm transition-opacity duration-300 animate-pulse-glow" />
        <div className="relative flex items-center bg-[#0a0a1a] rounded-full border border-white/[0.08] overflow-hidden">
          <input
            type="text"
            placeholder="example.com"
            value={domain}
            onChange={(e) => {
              setDomain(e.target.value);
              if (error) setError("");
            }}
            disabled={submitting}
            autoFocus
            className="flex-1 h-14 bg-transparent px-6 text-base text-white placeholder:text-[#555] outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={submitting}
            className="shrink-0 h-10 px-6 mr-2 rounded-full bg-brand-gradient text-white text-sm font-semibold flex items-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                Generate
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </div>
      {error && (
        <p className="text-sm text-red-400 mt-3 text-center">{error}</p>
      )}
    </form>
  );
}
