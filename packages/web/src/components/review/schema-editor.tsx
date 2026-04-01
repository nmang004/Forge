"use client";

/**
 * Dual-mode schema editor: field-level form (default) and raw JSON.
 * Form mode shows structured fields with confidence indicators.
 * JSON mode shows a textarea with syntax validation.
 */

import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import type { GeneratedSchema } from "@forge/engine";
import type { SchemaEdit } from "@/hooks/use-schema-editor";

interface SchemaEditorProps {
  schema: GeneratedSchema;
  edit: SchemaEdit | undefined;
  onInit: () => void;
  onFieldChange: (path: string, value: string) => void;
  onJsonLdChange: (jsonLd: Record<string, unknown>) => void;
}

type FieldDef = {
  label: string;
  path: string;
  type: "text" | "textarea" | "select" | "readonly";
};

/** Get a nested value from an object by dot-notation path. */
function getNestedValue(obj: Record<string, unknown>, path: string): string {
  const parts = path.split(".");
  let current: unknown = obj;
  for (const part of parts) {
    if (current == null || typeof current !== "object") return "";
    current = (current as Record<string, unknown>)[part];
  }
  if (current == null) return "";
  if (typeof current === "object") return JSON.stringify(current);
  return String(current);
}

const LOCAL_BUSINESS_TYPES = [
  "PestControlService",
  "HVACBusiness",
  "Plumber",
  "Electrician",
  "RoofingContractor",
  "LandscapingBusiness",
  "GeneralContractor",
  "HousekeepingService",
  "Locksmith",
  "MovingCompany",
  "HomeAndConstructionBusiness",
  "LocalBusiness",
  "LegalService",
] as const;

const LOCAL_BUSINESS_TYPE_SET = new Set<string>(LOCAL_BUSINESS_TYPES);

function isBusinessType(schemaType: string): boolean {
  // Exact schema.org types "Service" and "LegalService" are NOT LocalBusiness subtypes
  if (schemaType === "Service" || schemaType === "LegalService") return false;
  return LOCAL_BUSINESS_TYPE_SET.has(schemaType);
}

function getFieldLayout(schemaType: string): FieldDef[] {
  if (schemaType === "Organization") {
    return [
      { label: "Name", path: "name", type: "text" },
      { label: "URL", path: "url", type: "text" },
      { label: "Telephone", path: "telephone", type: "text" },
      { label: "Street Address", path: "address.streetAddress", type: "text" },
      { label: "City", path: "address.addressLocality", type: "text" },
      { label: "State", path: "address.addressRegion", type: "text" },
      { label: "ZIP", path: "address.postalCode", type: "text" },
      { label: "Social Profiles", path: "sameAs", type: "text" },
    ];
  }

  if (isBusinessType(schemaType)) {
    return [
      { label: "Type", path: "@type", type: "select" },
      { label: "Name", path: "name", type: "text" },
      { label: "URL", path: "url", type: "text" },
      { label: "Telephone", path: "telephone", type: "text" },
      { label: "Street Address", path: "address.streetAddress", type: "text" },
      { label: "City", path: "address.addressLocality", type: "text" },
      { label: "State", path: "address.addressRegion", type: "text" },
      { label: "ZIP", path: "address.postalCode", type: "text" },
      { label: "Opening Hours", path: "openingHours", type: "text" },
      { label: "Area Served", path: "areaServed.name", type: "text" },
    ];
  }

  if (schemaType === "Service") {
    return [
      { label: "Name", path: "name", type: "text" },
      { label: "Description", path: "description", type: "textarea" },
      { label: "URL", path: "url", type: "text" },
      { label: "Provider", path: "provider.name", type: "text" },
    ];
  }

  if (schemaType === "LegalService") {
    return [
      { label: "Name", path: "name", type: "text" },
      { label: "Description", path: "description", type: "textarea" },
      { label: "URL", path: "url", type: "text" },
      { label: "Provider", path: "provider.name", type: "text" },
    ];
  }

  if (schemaType === "Person") {
    return [
      { label: "Name", path: "name", type: "text" },
      { label: "Job Title", path: "jobTitle", type: "text" },
      { label: "URL", path: "url", type: "text" },
      { label: "Image", path: "image", type: "text" },
      { label: "Works For", path: "worksFor.name", type: "text" },
    ];
  }

  if (schemaType === "BreadcrumbList") {
    return [{ label: "Schema", path: "", type: "readonly" }];
  }

  if (schemaType === "ContactPage") {
    return [
      { label: "Name", path: "name", type: "text" },
      { label: "Description", path: "description", type: "textarea" },
      { label: "Telephone", path: "mentions.telephone", type: "text" },
    ];
  }

  if (schemaType === "AboutPage") {
    return [
      { label: "Name", path: "name", type: "text" },
      { label: "Description", path: "description", type: "textarea" },
    ];
  }

  if (schemaType === "BlogPosting") {
    return [
      { label: "Headline", path: "headline", type: "text" },
      { label: "Description", path: "description", type: "textarea" },
      { label: "Published", path: "datePublished", type: "text" },
      { label: "Author", path: "author.name", type: "text" },
      { label: "Article Body", path: "articleBody", type: "textarea" },
    ];
  }

  if (schemaType === "VideoObject") {
    return [
      { label: "Name", path: "name", type: "text" },
      { label: "Description", path: "description", type: "textarea" },
      { label: "Thumbnail URL", path: "thumbnailUrl", type: "text" },
      { label: "Upload Date", path: "uploadDate", type: "text" },
      { label: "Content URL", path: "contentUrl", type: "text" },
    ];
  }

  if (schemaType === "ProfilePage") {
    return [
      { label: "Name", path: "name", type: "readonly" },
      { label: "Description", path: "description", type: "readonly" },
    ];
  }

  if (schemaType === "WebPage") {
    return [
      { label: "Name", path: "name", type: "readonly" },
      { label: "Description", path: "description", type: "readonly" },
      { label: "Language", path: "inLanguage", type: "readonly" },
    ];
  }

  if (schemaType === "WebSite") {
    return [
      { label: "Name", path: "name", type: "readonly" },
      { label: "URL", path: "url", type: "readonly" },
    ];
  }

  return [];
}

/** Confidence indicator: 4 dots filled proportionally to score. */
function ConfidenceDots({ confidence }: { confidence: number }) {
  const filled = Math.round(confidence * 4);
  const color =
    confidence >= 0.7
      ? "text-emerald-400"
      : confidence >= 0.5
        ? "text-amber-400"
        : "text-red-400";
  return (
    <span
      className={`text-xs ${color} tracking-wider`}
      title={`${Math.round(confidence * 100)}%`}
    >
      {Array.from({ length: 4 }, (_, i) => (i < filled ? "\u25CF" : "\u25CB")).join("")}
    </span>
  );
}

function ModeToggle({
  mode,
  onChange,
}: {
  mode: "form" | "json";
  onChange: (m: "form" | "json") => void;
}) {
  return (
    <div className="inline-flex gap-0.5 rounded-full bg-muted p-0.5">
      <button
        type="button"
        className={`px-3 py-1 text-sm font-medium rounded-full transition-colors ${
          mode === "form" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
        }`}
        onClick={() => onChange("form")}
      >
        Form
      </button>
      <button
        type="button"
        className={`px-3 py-1 text-sm font-medium rounded-full transition-colors ${
          mode === "json" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
        }`}
        onClick={() => onChange("json")}
      >
        JSON
      </button>
    </div>
  );
}

/** Form mode: structured fields with confidence and validation indicators. */
function FormEditor({
  jsonLd,
  schemaType,
  validation,
  onFieldChange,
}: {
  jsonLd: Record<string, unknown>;
  schemaType: string;
  validation: import("@forge/engine").ValidationResult;
  onFieldChange: (path: string, value: string) => void;
}) {
  const layout = getFieldLayout(schemaType);

  const issuesByProp = new Map<string, import("@forge/engine").ValidationIssue[]>();
  for (const issue of validation.issues) {
    const existing = issuesByProp.get(issue.property) ?? [];
    existing.push(issue);
    issuesByProp.set(issue.property, existing);
  }

  const fields: FieldDef[] =
    layout.length > 0
      ? layout
      : Object.keys(jsonLd)
          .filter((k) => k !== "@context" && k !== "@type" && k !== "@id")
          .map((k) => ({ label: k, path: k, type: "text" as const }));

  if (schemaType === "BreadcrumbList") {
    return (
      <div className="rounded-lg border border-white/[0.06] bg-[#0a0a1a] p-4">
        <p className="mb-2 text-sm font-medium text-[#888]">
          BreadcrumbList (read-only)
        </p>
        <pre className="whitespace-pre-wrap text-xs font-mono text-[#888]">
          {JSON.stringify(jsonLd, null, 2)}
        </pre>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {fields.map((field) => {
        if (field.path === "@context") return null;
        if (field.path === "@type" && field.type !== "select") return null;

        const value = getNestedValue(jsonLd, field.path);
        const issues = issuesByProp.get(field.path);
        const warnings = issues?.filter((i) => i.severity === "warning") ?? [];

        return (
          <div key={field.path} className="space-y-1">
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium leading-none" htmlFor={`field-${field.path}`}>
                {field.label}
              </label>
            </div>

            {field.type === "select" ? (
              <select
                id={`field-${field.path}`}
                value={value}
                onChange={(e) => onFieldChange(field.path, e.target.value)}
                className="flex h-9 w-full rounded-md border border-white/[0.1] bg-[#0a0a1a] px-3 py-1 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2d8cf0]/50"
              >
                {LOCAL_BUSINESS_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            ) : field.type === "textarea" ? (
              <textarea
                id={`field-${field.path}`}
                value={value}
                onChange={(e) => onFieldChange(field.path, e.target.value)}
                rows={3}
                className="flex w-full rounded-md border border-white/[0.1] bg-[#0a0a1a] px-3 py-2 text-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2d8cf0]/50"
              />
            ) : (
              <Input
                id={`field-${field.path}`}
                value={value}
                onChange={(e) => onFieldChange(field.path, e.target.value)}
              />
            )}

            {warnings.map((w) => (
              <p key={w.ruleId} className="flex items-center gap-1 text-xs text-amber-400">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="h-3.5 w-3.5 shrink-0">
                  <path fillRule="evenodd" d="M6.701 2.25c.577-1 2.02-1 2.598 0l5.196 9a1.5 1.5 0 0 1-1.299 2.25H2.804a1.5 1.5 0 0 1-1.3-2.25l5.197-9ZM8 5a.75.75 0 0 1 .75.75v2.5a.75.75 0 0 1-1.5 0v-2.5A.75.75 0 0 1 8 5Zm0 6.5a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Z" clipRule="evenodd" />
                </svg>
                {w.message}
              </p>
            ))}
          </div>
        );
      })}
    </div>
  );
}

/** JSON mode: raw textarea with parse validation. */
function JsonEditor({
  jsonLd,
  onJsonChange,
  isModified,
}: {
  jsonLd: Record<string, unknown>;
  onJsonChange: (updated: Record<string, unknown>) => void;
  isModified: boolean;
}) {
  const [raw, setRaw] = useState(() => JSON.stringify(jsonLd, null, 2));
  const [error, setError] = useState<string | null>(null);

  // Sync when external jsonLd changes (e.g., form edits)
  useEffect(() => {
    setRaw(JSON.stringify(jsonLd, null, 2));
  }, [jsonLd]);

  function handleBlur() {
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      setError(null);
      onJsonChange(parsed);
    } catch {
      setError("Invalid JSON");
    }
  }

  return (
    <div className="space-y-2">
      {isModified && (
        <Badge variant="secondary" className="text-xs">Modified</Badge>
      )}
      <textarea
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
        onBlur={handleBlur}
        rows={20}
        spellCheck={false}
        className={`w-full rounded-lg border bg-[hsl(248_55%_10%)] px-4 py-3 font-mono text-sm text-emerald-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${
          error ? "border-red-500 ring-1 ring-red-500" : "border-border"
        }`}
      />
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}

/** Dual-mode schema editor component. */
export function SchemaEditor({
  schema,
  edit,
  onInit,
  onFieldChange,
  onJsonLdChange,
}: SchemaEditorProps) {
  const [mode, setMode] = useState<"form" | "json">("form");

  // Initialize edit state on first render if not already initialized
  useEffect(() => {
    if (!edit) onInit();
  }, [edit, onInit]);

  const jsonLd = edit?.currentJsonLd ?? schema.jsonLd;
  const isModified = edit?.isModified ?? false;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Schema Editor</h3>
        <ModeToggle mode={mode} onChange={setMode} />
      </div>

      {mode === "form" ? (
        <FormEditor
          jsonLd={jsonLd}
          schemaType={schema.schemaType}
          validation={schema.validation}
          onFieldChange={onFieldChange}
        />
      ) : (
        <JsonEditor
          jsonLd={jsonLd}
          onJsonChange={onJsonLdChange}
          isModified={isModified}
        />
      )}
    </div>
  );
}
