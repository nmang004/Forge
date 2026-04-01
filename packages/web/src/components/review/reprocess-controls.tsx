"use client";

/**
 * Re-extract button for failed or low-confidence pages.
 * Shows inline progress while reprocessing.
 */

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { RefreshCw, Loader2 } from "lucide-react";

interface ReprocessControlsProps {
  jobId: string;
  urls: string[];
  onComplete: () => void;
}

/** Re-extract button shown in filter bar for batch reprocessing. */
export function ReprocessControls({ jobId, urls, onComplete }: ReprocessControlsProps) {
  const [isConfirming, setIsConfirming] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  if (urls.length === 0) return null;

  async function handleConfirm() {
    setIsConfirming(false);
    setIsProcessing(true);

    try {
      const resp = await fetch(`/api/jobs/${jobId}/reprocess`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ urls }),
      });

      if (resp.ok) {
        const data = await resp.json();
        // Wait estimated time then refresh
        const waitMs = Math.min((data.estimatedSeconds ?? 10) * 1000, 60000);
        setTimeout(() => {
          setIsProcessing(false);
          onComplete();
        }, waitMs);
      } else {
        console.error("[reprocess] Failed:", resp.status);
        setIsProcessing(false);
      }
    } catch {
      setIsProcessing(false);
    }
  }

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setIsConfirming(true)}
        disabled={isProcessing}
        className="text-xs"
      >
        {isProcessing ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />
            Re-extracting...
          </>
        ) : (
          <>
            <RefreshCw className="h-3.5 w-3.5 mr-1" />
            Re-extract {urls.length} page{urls.length > 1 ? "s" : ""}
          </>
        )}
      </Button>

      <Dialog open={isConfirming} onOpenChange={setIsConfirming}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Re-extract pages?</DialogTitle>
            <DialogDescription>
              This will re-extract {urls.length} page{urls.length > 1 ? "s" : ""} and
              regenerate their schema. This may take a few seconds per page.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsConfirming(false)}>
              Cancel
            </Button>
            <Button onClick={handleConfirm}>Continue</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

interface SingleReprocessButtonProps {
  jobId: string;
  url: string;
  onComplete: () => void;
}

/** Re-extract button for a single page in the expanded detail view. */
export function SingleReprocessButton({ jobId, url, onComplete }: SingleReprocessButtonProps) {
  const [isProcessing, setIsProcessing] = useState(false);

  async function handleReprocess() {
    setIsProcessing(true);
    try {
      const resp = await fetch(`/api/jobs/${jobId}/reprocess`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ urls: [url] }),
      });

      if (resp.ok) {
        const data = await resp.json();
        const waitMs = Math.min((data.estimatedSeconds ?? 5) * 1000, 30000);
        setTimeout(() => {
          setIsProcessing(false);
          onComplete();
        }, waitMs);
      } else {
        setIsProcessing(false);
      }
    } catch {
      setIsProcessing(false);
    }
  }

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleReprocess}
      disabled={isProcessing}
      className="text-xs"
    >
      {isProcessing ? (
        <>
          <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />
          Re-extracting...
        </>
      ) : (
        <>
          <RefreshCw className="h-3.5 w-3.5 mr-1" />
          Re-extract
        </>
      )}
    </Button>
  );
}
