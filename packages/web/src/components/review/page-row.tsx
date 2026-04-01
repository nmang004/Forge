"use client";

/**
 * Expandable row in the review page tree.
 * Collapsed: shows validation status, page type, path, schema types, confidence, method.
 * Expanded: renders SchemaDetail panel below.
 */

import type { AssemblyOutput } from "@forge/engine";
import { ClassificationMethod } from "@forge/engine";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { pageTypeBadgeClass, pageTypeLabel } from "@/lib/page-type-colors";
import { ConfidenceBadge } from "./confidence-badge";
import {
  ChevronRight,
  ChevronDown,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  MinusCircle,
  Pencil,
  Flag,
} from "lucide-react";

interface PageRowProps {
  assembly: AssemblyOutput;
  confidence: number;
  method: string;
  isExpanded: boolean;
  isModified: boolean;
  isReported: boolean;
  onToggle: () => void;
}

function extractDisplayPath(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.pathname;
  } catch {
    return url;
  }
}

function truncate(str: string, max: number): string {
  return str.length > max ? str.slice(0, max) + "..." : str;
}

/** Determine validation status from assembly output. */
function getValidationStatus(assembly: AssemblyOutput): "valid" | "warning" | "error" | "skipped" {
  if (assembly.schemas.length === 0) return "skipped";
  const hasError = assembly.schemas.some((s) =>
    s.validation.issues.some((i) => i.severity === "error")
  );
  if (hasError) return "error";
  const hasWarning = assembly.schemas.some((s) =>
    s.validation.issues.some((i) => i.severity === "warning")
  );
  if (hasWarning) return "warning";
  return "valid";
}

const statusConfig = {
  valid: { icon: CheckCircle2, color: "text-emerald-400", label: "Valid" },
  warning: { icon: AlertTriangle, color: "text-amber-400", label: "Warning" },
  error: { icon: XCircle, color: "text-red-400", label: "Error" },
  skipped: { icon: MinusCircle, color: "text-zinc-500", label: "Skipped" },
};

export function PageRow({
  assembly,
  confidence,
  method,
  isExpanded,
  isModified,
  isReported,
  onToggle,
}: PageRowProps) {
  const path = extractDisplayPath(assembly.url);
  const status = getValidationStatus(assembly);
  const config = statusConfig[status];
  const StatusIcon = config.icon;
  const schemaTypes = assembly.schemas.map((s) => s.schemaType);

  return (
    <button
      onClick={onToggle}
      className={`flex items-center gap-3 px-5 py-3 transition-all duration-150 w-full text-left ${
        isExpanded
          ? "bg-white/[0.04]"
          : "hover:bg-white/[0.03]"
      }`}
    >
      {/* Expand/collapse chevron */}
      {isExpanded ? (
        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
      ) : (
        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
      )}

      {/* Validation status icon */}
      <Tooltip>
        <TooltipTrigger>
          <StatusIcon className={`h-4 w-4 shrink-0 ${config.color}`} />
        </TooltipTrigger>
        <TooltipContent>{config.label}</TooltipContent>
      </Tooltip>

      {/* Page type badge */}
      <Badge
        variant="outline"
        className={`text-xs shrink-0 ${pageTypeBadgeClass[assembly.pageType]}`}
      >
        {pageTypeLabel(assembly.pageType)}
      </Badge>

      {/* URL path */}
      <div className="flex-1 min-w-0">
        <Tooltip>
          <TooltipTrigger className="text-left">
            <span className="text-sm font-mono truncate block">
              {truncate(path, 50)}
            </span>
          </TooltipTrigger>
          <TooltipContent side="bottom" align="start">
            <p className="font-mono text-xs">{assembly.url}</p>
          </TooltipContent>
        </Tooltip>
      </div>

      {/* Confidence */}
      <ConfidenceBadge confidence={confidence} />

      {/* Classification method */}
      <Badge
        variant="outline"
        className={`text-xs shrink-0 ${
          method === ClassificationMethod.LLM
            ? "bg-violet-500/15 text-violet-300 border-violet-500/30"
            : "text-muted-foreground"
        }`}
      >
        {method === ClassificationMethod.LLM ? "AI" : method}
      </Badge>

      {/* Schema type badges */}
      {schemaTypes.length > 0 && (
        <div className="hidden sm:flex items-center gap-1 shrink-0">
          {schemaTypes.map((t) => (
            <Badge key={t} variant="outline" className="text-[10px] py-0 px-1.5">
              {t}
            </Badge>
          ))}
        </div>
      )}

      {/* Schema count badge (always visible) */}
      {assembly.schemas.length > 0 && (
        <Badge variant="outline" className="text-xs shrink-0 tabular-nums">
          {assembly.schemas.length} schema{assembly.schemas.length > 1 ? "s" : ""}
        </Badge>
      )}

      {/* Existing schema conflict indicator */}
      {assembly.hasConflict && (
        <Tooltip>
          <TooltipTrigger>
            <Badge variant="outline" className="text-xs shrink-0 bg-amber-500/15 text-amber-300 border-amber-500/30">
              Existing
            </Badge>
          </TooltipTrigger>
          <TooltipContent>Existing schema detected on this page</TooltipContent>
        </Tooltip>
      )}

      {/* Modified indicator */}
      {isModified && (
        <Tooltip>
          <TooltipTrigger>
            <Pencil className="h-3.5 w-3.5 shrink-0 text-primary" />
          </TooltipTrigger>
          <TooltipContent>Schema modified</TooltipContent>
        </Tooltip>
      )}

      {/* Reported indicator */}
      {isReported && (
        <Tooltip>
          <TooltipTrigger>
            <Flag className="h-3.5 w-3.5 shrink-0 text-amber-400" />
          </TooltipTrigger>
          <TooltipContent>Issue reported</TooltipContent>
        </Tooltip>
      )}
    </button>
  );
}
