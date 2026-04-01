"use client";

/** Error state for failed jobs with brand styling. */

import { AlertCircle, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

interface ErrorViewProps {
  error?: string;
  phase?: string;
  jobId: string;
}

export function ErrorView({ error, phase, jobId }: ErrorViewProps) {
  return (
    <div className="flex flex-col items-center py-24 px-4 max-w-md mx-auto gap-6 animate-fade-in-up">
      <div className="h-16 w-16 rounded-full bg-red-500/10 flex items-center justify-center">
        <AlertCircle className="h-8 w-8 text-red-400" />
      </div>
      <div className="text-center space-y-2">
        <h2 className="font-heading text-xl font-semibold">Job Failed</h2>
        {error && (
          <p className="text-sm text-muted-foreground">{error}</p>
        )}
        {phase && (
          <p className="text-xs text-muted-foreground/60">
            Failed during: {phase} phase
          </p>
        )}
        <p className="text-xs text-muted-foreground/60 font-mono">
          {jobId}
        </p>
      </div>
      <Link href="/">
        <Button variant="outline">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Start New Job
        </Button>
      </Link>
    </div>
  );
}
