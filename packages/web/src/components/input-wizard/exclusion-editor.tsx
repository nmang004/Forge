"use client";

/** Collapsible exclusion pattern editor with add/remove and reset to defaults. */

import { useState } from "react";
import { ChevronDown, X, Plus, RotateCcw } from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { DEFAULT_EXCLUSION_PATTERNS } from "@forge/engine";

interface ExclusionEditorProps {
  patterns: string[];
  onPatternsChange: (patterns: string[]) => void;
}

export function ExclusionEditor({ patterns, onPatternsChange }: ExclusionEditorProps) {
  const [newPattern, setNewPattern] = useState("");

  function addPattern() {
    const trimmed = newPattern.trim();
    if (trimmed && !patterns.includes(trimmed)) {
      onPatternsChange([...patterns, trimmed]);
      setNewPattern("");
    }
  }

  function removePattern(pattern: string) {
    onPatternsChange(patterns.filter((p) => p !== pattern));
  }

  function resetToDefaults() {
    onPatternsChange([...DEFAULT_EXCLUSION_PATTERNS]);
  }

  return (
    <Collapsible>
      <CollapsibleTrigger className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors py-1">
        <ChevronDown className="h-4 w-4" />
        Exclusion Patterns ({patterns.length})
      </CollapsibleTrigger>
      <CollapsibleContent className="pt-3 space-y-3">
        <p className="text-xs text-muted-foreground">
          URLs matching these patterns will be skipped. Patterns match against URL paths.
        </p>

        <ScrollArea className="max-h-40">
          <div className="flex flex-wrap gap-1.5">
            {patterns.map((pattern) => (
              <Badge
                key={pattern}
                variant="secondary"
                className="text-xs gap-1 pr-1"
              >
                {pattern}
                <button
                  type="button"
                  onClick={() => removePattern(pattern)}
                  className="hover:text-destructive transition-colors"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
        </ScrollArea>

        <div className="flex gap-2">
          <Input
            type="text"
            placeholder="Add pattern (e.g., /careers/)"
            value={newPattern}
            onChange={(e) => setNewPattern(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addPattern())}
            className="text-sm h-8"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addPattern}
            disabled={!newPattern.trim()}
          >
            <Plus className="h-3.5 w-3.5" />
          </Button>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={resetToDefaults}
          className="text-xs"
        >
          <RotateCcw className="h-3 w-3 mr-1" />
          Reset to defaults
        </Button>
      </CollapsibleContent>
    </Collapsible>
  );
}
