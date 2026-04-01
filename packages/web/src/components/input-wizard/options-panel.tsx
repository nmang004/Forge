"use client";

/** Collapsible advanced options: vertical, browser rendering, LLM enrichment. */

import { ChevronDown, Info } from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface OptionsPanelProps {
  vertical: string;
  onVerticalChange: (value: string) => void;
  browserRendering: boolean;
  onBrowserRenderingChange: (value: boolean) => void;
  llmEnrichment: boolean;
  onLlmEnrichmentChange: (value: boolean) => void;
}

export function OptionsPanel({
  vertical,
  onVerticalChange,
  browserRendering,
  onBrowserRenderingChange,
  llmEnrichment,
  onLlmEnrichmentChange,
}: OptionsPanelProps) {
  return (
    <Collapsible>
      <CollapsibleTrigger className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors py-1">
        <ChevronDown className="h-4 w-4" />
        Advanced Options
      </CollapsibleTrigger>
      <CollapsibleContent className="pt-3 space-y-4">
        <div className="space-y-1">
          <label className="text-sm font-medium">Vertical</label>
          <Select
            value={vertical}
            onValueChange={(val) => { if (val) onVerticalChange(val); }}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="auto_detect">Auto-detect</SelectItem>
              <SelectItem value="home_services">Home Services</SelectItem>
              <SelectItem value="legal">Legal</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <label className="text-sm font-medium">Browser Rendering</label>
            <Tooltip>
              <TooltipTrigger>
                <Info className="h-3.5 w-3.5 text-muted-foreground" />
              </TooltipTrigger>
              <TooltipContent>
                <p className="max-w-xs">Enable for sites that render content with JavaScript (SPAs)</p>
              </TooltipContent>
            </Tooltip>
          </div>
          <Switch
            checked={browserRendering}
            onCheckedChange={onBrowserRenderingChange}
          />
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <label className="text-sm font-medium">LLM Enrichment</label>
            <Tooltip>
              <TooltipTrigger>
                <Info className="h-3.5 w-3.5 text-muted-foreground" />
              </TooltipTrigger>
              <TooltipContent>
                <p className="max-w-xs">Use AI to classify ambiguous URLs</p>
              </TooltipContent>
            </Tooltip>
          </div>
          <Switch
            checked={llmEnrichment}
            onCheckedChange={onLlmEnrichmentChange}
          />
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
