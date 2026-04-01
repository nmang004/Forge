"use client";

/**
 * Side-by-side comparison of existing schema (from the page) vs Forge-generated schema.
 * Highlights added, removed, and changed fields.
 */

import { useMemo } from "react";

interface ComparisonViewProps {
  existing: Record<string, unknown>;
  generated: Record<string, unknown>;
  schemaType: string;
}

type DiffKind = "unchanged" | "changed" | "added" | "removed";

interface DiffEntry {
  key: string;
  kind: DiffKind;
  existingValue?: string;
  generatedValue?: string;
}

function flattenObject(
  obj: Record<string, unknown>,
  prefix = ""
): Map<string, string> {
  const result = new Map<string, string>();

  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;

    if (value !== null && typeof value === "object" && !Array.isArray(value)) {
      const nested = flattenObject(value as Record<string, unknown>, fullKey);
      for (const [nestedKey, nestedVal] of nested) {
        result.set(nestedKey, nestedVal);
      }
    } else {
      result.set(fullKey, JSON.stringify(value));
    }
  }

  return result;
}

function computeDiff(
  existing: Record<string, unknown>,
  generated: Record<string, unknown>
): DiffEntry[] {
  const existingFlat = flattenObject(existing);
  const generatedFlat = flattenObject(generated);

  const allKeys = new Set([...existingFlat.keys(), ...generatedFlat.keys()]);
  const entries: DiffEntry[] = [];

  for (const key of Array.from(allKeys).sort()) {
    const existingValue = existingFlat.get(key);
    const generatedValue = generatedFlat.get(key);

    if (existingValue !== undefined && generatedValue !== undefined) {
      entries.push({
        key,
        kind: existingValue === generatedValue ? "unchanged" : "changed",
        existingValue,
        generatedValue,
      });
    } else if (existingValue !== undefined) {
      entries.push({
        key,
        kind: "removed",
        existingValue,
      });
    } else {
      entries.push({
        key,
        kind: "added",
        generatedValue,
      });
    }
  }

  return entries;
}

const bgMap: Record<DiffKind, string> = {
  unchanged: "",
  changed: "bg-amber-100/50 dark:bg-amber-900/20",
  added: "bg-green-100/50 dark:bg-green-900/20",
  removed: "bg-red-100/50 dark:bg-red-900/20",
};

function DiffLine({
  label,
  value,
  kind,
  side,
}: {
  label: string;
  value?: string;
  kind: DiffKind;
  side: "existing" | "generated";
}) {
  const isBlank =
    (side === "existing" && kind === "added") ||
    (side === "generated" && kind === "removed");

  if (isBlank) {
    return (
      <div className={`px-2 py-0.5 ${bgMap[kind]}`}>
        <span className="select-none text-muted-foreground">&nbsp;</span>
      </div>
    );
  }

  return (
    <div className={`px-2 py-0.5 ${bgMap[kind]}`}>
      <span className="select-none text-muted-foreground">{label}: </span>
      <span>{value}</span>
    </div>
  );
}

export function ComparisonView({
  existing,
  generated,
  schemaType,
}: ComparisonViewProps) {
  const diff = useMemo(() => computeDiff(existing, generated), [existing, generated]);

  const hasGenerated = Object.keys(generated).length > 0;

  return (
    <div className="space-y-2">
      <h4 className="text-sm font-medium">{schemaType}</h4>

      {!hasGenerated ? (
        <p className="text-sm text-muted-foreground">
          No matching generated schema for comparison.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Existing side */}
          <div className="overflow-hidden rounded-lg border border-white/[0.06] bg-[#0a0a1a]">
            <div className="border-b border-white/[0.06] bg-white/[0.02] px-3 py-2 text-xs font-semibold text-[#888]">
              Existing
            </div>
            <pre className="max-h-[400px] overflow-auto p-3 font-mono text-xs">
              {diff.map((entry, idx) => (
                <DiffLine
                  key={`existing-${idx}`}
                  label={entry.key}
                  value={entry.existingValue}
                  kind={entry.kind}
                  side="existing"
                />
              ))}
            </pre>
          </div>

          {/* Generated side */}
          <div className="overflow-hidden rounded-lg border border-white/[0.06] bg-[#0a0a1a]">
            <div className="border-b border-white/[0.06] bg-white/[0.02] px-3 py-2 text-xs font-semibold text-[#888]">
              Generated
            </div>
            <pre className="max-h-[400px] overflow-auto p-3 font-mono text-xs">
              {diff.map((entry, idx) => (
                <DiffLine
                  key={`generated-${idx}`}
                  label={entry.key}
                  value={entry.generatedValue}
                  kind={entry.kind}
                  side="generated"
                />
              ))}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
