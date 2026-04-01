"use client";

/**
 * Copies a single JSON-LD block (wrapped in script tags) to clipboard.
 * Shows "Copied!" confirmation for 2 seconds.
 */

import { useState, useCallback } from "react";
import { Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { wrapInGraph, wrapSingleEntity } from "@forge/engine";

interface CopyButtonProps {
  jsonLd: Record<string, unknown> | Record<string, unknown>[];
  label?: string;
}

function buildScriptBlock(obj: Record<string, unknown>): string {
  return `<script type="application/ld+json">\n${JSON.stringify(obj, null, 2)}\n</script>`;
}

export function CopyButton({ jsonLd, label = "Copy JSON-LD" }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    let text: string;
    if (Array.isArray(jsonLd)) {
      // Copy All: combine into @graph
      const graphObj = wrapInGraph(jsonLd);
      text = buildScriptBlock(graphObj);
    } else {
      // Copy single entity: add @context
      const wrapped = wrapSingleEntity(jsonLd);
      text = buildScriptBlock(wrapped);
    }
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [jsonLd]);

  return (
    <Button variant="outline" size="sm" onClick={handleCopy} disabled={copied}>
      {copied ? (
        <>
          <Check className="mr-2 h-4 w-4" />
          Copied!
        </>
      ) : (
        <>
          <Copy className="mr-2 h-4 w-4" />
          {label}
        </>
      )}
    </Button>
  );
}
