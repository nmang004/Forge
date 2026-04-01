"use client";

/**
 * Schema detail panel rendered below an expanded page row.
 * Contains tabs per schema type, validation banners, and copy buttons.
 */

import { useState } from "react";
import { Flag, AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react";
import type { AssemblyOutput, GeneratedSchema, PageType, ValidationIssue } from "@forge/engine";
import type { UseSchemaEditorReturn } from "@/hooks/use-schema-editor";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { SchemaEditor } from "./schema-editor";
import { ComparisonView } from "./comparison-view";
import { CopyButton } from "../export/copy-button";
import { PageTypeSelect } from "./page-type-select";
import { SingleReprocessButton } from "./reprocess-controls";

interface SchemaDetailProps {
  assemblyOutput: AssemblyOutput;
  editorState: UseSchemaEditorReturn;
  onReclassify: (url: string, newPageType: PageType) => void;
  onReportIssue: (url: string) => void;
  vertical: string;
  jobId: string;
}

function getOverallStatus(schemas: GeneratedSchema[]): "valid" | "warning" | "error" | "empty" {
  if (schemas.length === 0) return "empty";
  const hasError = schemas.some((s) =>
    s.validation.issues.some((i) => i.severity === "error")
  );
  if (hasError) return "error";
  const hasWarning = schemas.some((s) =>
    s.validation.issues.some((i) => i.severity === "warning")
  );
  if (hasWarning) return "warning";
  return "valid";
}

const borderColorMap: Record<string, string> = {
  valid: "border-l-emerald-500",
  warning: "border-l-amber-500",
  error: "border-l-red-500",
  empty: "border-l-zinc-600",
};

function ValidationBanner({ schema }: { schema: GeneratedSchema }) {
  const [open, setOpen] = useState(false);
  const { validation } = schema;

  if (validation.valid && validation.issues.length === 0) {
    return (
      <div className="flex items-center gap-2 rounded-md bg-emerald-500/10 border border-emerald-500/20 px-3 py-2 text-sm text-emerald-300">
        <CheckCircle2 className="h-4 w-4 shrink-0" />
        Valid - Ready for deployment
      </div>
    );
  }

  const errors = validation.issues.filter((i) => i.severity === "error");
  const warnings = validation.issues.filter((i) => i.severity === "warning");
  const infos = validation.issues.filter((i) => i.severity === "info");

  if (errors.length > 0) {
    return (
      <div className="rounded-md bg-red-500/10 border border-red-500/20 px-3 py-2 text-sm">
        <div className="flex items-center gap-2 text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          Validation errors - Schema not output
        </div>
        <IssueList issues={[...errors, ...warnings, ...infos]} />
      </div>
    );
  }

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <div className="rounded-md bg-amber-500/10 border border-amber-500/20 px-3 py-2 text-sm">
        <CollapsibleTrigger>
          <button className="flex w-full items-center gap-2 text-left text-amber-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            Warnings found - Review recommended
            <span className="ml-auto text-xs underline">
              {open ? "Hide" : "Show"} details
            </span>
          </button>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <IssueList issues={[...warnings, ...infos]} />
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}

function IssueList({ issues }: { issues: ValidationIssue[] }) {
  if (issues.length === 0) return null;

  const iconMap = {
    error: <AlertCircle className="h-3.5 w-3.5 shrink-0 text-red-400" />,
    warning: <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />,
    info: <Info className="h-3.5 w-3.5 shrink-0 text-primary" />,
  };

  return (
    <ul className="mt-2 space-y-1">
      {issues.map((issue, idx) => (
        <li key={`${issue.ruleId}-${idx}`} className="flex items-start gap-2 text-xs">
          {iconMap[issue.severity]}
          <span>
            <code className="rounded bg-black/5 px-1 py-0.5">{issue.property}</code>{" "}
            {issue.message}
          </span>
        </li>
      ))}
    </ul>
  );
}

function wrapScriptTag(jsonLd: Record<string, unknown>): string {
  return `<script type="application/ld+json">\n${JSON.stringify(jsonLd, null, 2)}\n</script>`;
}

export function SchemaDetail({
  assemblyOutput,
  editorState,
  onReclassify,
  onReportIssue,
  vertical,
  jobId,
}: SchemaDetailProps) {
  const { url, schemas, existingSchema, pageType } = assemblyOutput;
  const status = getOverallStatus(schemas);
  const hasExisting = existingSchema.length > 0;
  const isEmpty = schemas.length === 0;

  const defaultTab =
    schemas.length > 0 ? schemas[0].schemaType : hasExisting ? "existing" : "empty";

  // Check if extraction failed (no schemas and not a utility/unclassified page)
  const isExtractionFailure =
    isEmpty &&
    pageType !== ("utility" as PageType) &&
    pageType !== ("unclassified" as PageType);

  return (
    <Card className={`mx-5 mb-4 border-l-4 ${borderColorMap[status]} bg-[#0d0d1a] border-white/[0.06]`}>
      <CardContent className="p-5">
        {/* Header row */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <PageTypeSelect
              currentType={pageType}
              vertical={vertical}
              onReclassify={(newType) => onReclassify(url, newType)}
            />
            {schemas.length > 0 && (
              <Badge variant="secondary" className="text-xs">
                {schemas.length} schema{schemas.length !== 1 ? "s" : ""}
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-2">
            {schemas.length > 0 && (
              <CopyButton
                jsonLd={schemas.map((s) => {
                  const edit = editorState.getEdit(url, schemas.indexOf(s));
                  return edit?.currentJsonLd ?? s.jsonLd;
                })}
                label="Copy All"
              />
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onReportIssue(url)}
              className="text-muted-foreground hover:text-foreground"
            >
              <Flag className="mr-1.5 h-3.5 w-3.5" />
              Report Issue
            </Button>
          </div>
        </div>

        {/* Extraction failure state */}
        {isExtractionFailure && (
          <div className="py-6 text-center space-y-3">
            <p className="text-sm text-muted-foreground">
              Extraction failed for this page.
            </p>
            <SingleReprocessButton
              jobId={jobId}
              url={url}
              onComplete={() => window.location.reload()}
            />
          </div>
        )}

        {/* Empty state for utility/unclassified */}
        {isEmpty && !isExtractionFailure && (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No schema generated for this page type.
          </p>
        )}

        {/* Schema tabs */}
        {!isEmpty && (
          <Tabs defaultValue={defaultTab}>
            <TabsList className="mb-3">
              {schemas.map((schema) => (
                <TabsTrigger key={schema.schemaType} value={schema.schemaType}>
                  {schema.schemaType}
                </TabsTrigger>
              ))}
              {hasExisting && (
                <TabsTrigger value="existing">
                  Existing
                </TabsTrigger>
              )}
            </TabsList>

            {schemas.map((schema, index) => {
              const edit = editorState.getEdit(url, index);

              return (
                <TabsContent key={schema.schemaType} value={schema.schemaType} className="space-y-3">
                  <ValidationBanner schema={schema} />

                  <SchemaEditor
                    schema={schema}
                    edit={edit}
                    onInit={() => editorState.initEdit(url, index, schema.jsonLd)}
                    onFieldChange={(path, value) =>
                      editorState.updateField(url, index, path, value)
                    }
                    onJsonLdChange={(jsonLd) =>
                      editorState.updateJsonLd(url, index, jsonLd)
                    }
                  />

                  <div className="flex justify-end">
                    <CopyButton
                      jsonLd={edit?.currentJsonLd ?? schema.jsonLd}
                      label={`Copy ${schema.schemaType}`}
                    />
                  </div>
                </TabsContent>
              );
            })}

            {hasExisting && (
              <TabsContent value="existing" className="space-y-3">
                {existingSchema.map((existing, idx) => {
                  const matchingGenerated = schemas.find(
                    (s) =>
                      s.jsonLd["@type"] === existing["@type"] ||
                      s.schemaType.toLowerCase() === String(existing["@type"] ?? "").toLowerCase()
                  );

                  return (
                    <ComparisonView
                      key={idx}
                      existing={existing}
                      generated={matchingGenerated?.jsonLd ?? {}}
                      schemaType={String(existing["@type"] ?? `Schema ${idx + 1}`)}
                    />
                  );
                })}
              </TabsContent>
            )}
          </Tabs>
        )}
      </CardContent>
    </Card>
  );
}
