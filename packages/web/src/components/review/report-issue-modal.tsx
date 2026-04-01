"use client";

/**
 * Modal for reporting issues with generated schema.
 * Fires feedback to Slack via the feedback API route.
 */

import { useState, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

const ISSUE_TYPES = [
  "Wrong classification",
  "Incorrect data",
  "Missing field",
  "Other",
] as const;

type IssueType = (typeof ISSUE_TYPES)[number];

const MAX_NOTES = 500;

interface ReportIssueModalProps {
  jobId: string;
  url: string;
  generatedSchema: Record<string, unknown>[];
  isOpen: boolean;
  onClose: () => void;
  onReported: () => void;
}

export function ReportIssueModal({
  jobId,
  url,
  generatedSchema,
  isOpen,
  onClose,
  onReported,
}: ReportIssueModalProps) {
  const [issueType, setIssueType] = useState<IssueType | null>(null);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const resetState = useCallback(() => {
    setIssueType(null);
    setNotes("");
    setSubmitting(false);
    setError(null);
    setSuccess(false);
  }, []);

  const handleClose = useCallback(() => {
    if (!submitting) {
      resetState();
      onClose();
    }
  }, [submitting, resetState, onClose]);

  const handleSubmit = useCallback(async () => {
    if (!issueType) return;

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/api/jobs/${jobId}/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url,
          issueType,
          notes,
          generatedSchema: generatedSchema[0] || {},
        }),
      });

      if (!res.ok) throw new Error("Failed to submit feedback");

      setSuccess(true);
      onReported();

      setTimeout(() => {
        resetState();
        onClose();
      }, 1500);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }, [issueType, notes, jobId, url, generatedSchema, onReported, onClose, resetState]);

  const remaining = MAX_NOTES - notes.length;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) handleClose(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Report an Issue</DialogTitle>
          <DialogDescription>
            Let us know what&apos;s wrong with the generated schema for this page.
          </DialogDescription>
        </DialogHeader>

        {success ? (
          <div className="py-6 text-center text-sm text-emerald-400 font-medium">
            Thanks for the feedback!
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Issue type</label>
              <div className="grid grid-cols-2 gap-2">
                {ISSUE_TYPES.map((type) => (
                  <Button
                    key={type}
                    type="button"
                    variant={issueType === type ? "default" : "outline"}
                    size="sm"
                    className="justify-start"
                    onClick={() => setIssueType(type)}
                  >
                    {type}
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">
                Notes{" "}
                <span className="text-muted-foreground font-normal">(optional)</span>
              </label>
              <textarea
                className="flex min-h-[80px] w-full rounded-md border border-white/[0.1] bg-[#0a0a1a] px-3 py-2 text-sm placeholder:text-[#555] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2d8cf0]/50 disabled:cursor-not-allowed disabled:opacity-50"
                placeholder="Describe the issue..."
                maxLength={MAX_NOTES}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
              <div className="text-xs text-muted-foreground text-right">
                {remaining} characters remaining
              </div>
            </div>

            {error && (
              <div className="text-sm text-destructive">{error}</div>
            )}
          </div>
        )}

        {!success && (
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={handleClose} disabled={submitting}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={!issueType || submitting}>
              {submitting ? "Submitting..." : "Submit"}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
