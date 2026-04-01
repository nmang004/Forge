/**
 * Bulk export ZIP generation for schema files.
 * Produces a ZIP with JSON-LD files organized by URL path and a manifest CSV.
 */

import archiver from "archiver";
import { Readable, PassThrough } from "node:stream";
import { wrapInGraph } from "@forge/engine";
import type { AssemblyOutput } from "@forge/engine";

/** Determine validation status for an assembly output. */
function getStatus(output: AssemblyOutput): string {
  if (output.schemas.length === 0) return "skipped";
  const hasError = output.schemas.some((s) =>
    s.validation.issues.some((i) => i.severity === "error")
  );
  if (hasError) return "error";
  const hasWarning = output.schemas.some((s) =>
    s.validation.issues.some((i) => i.severity === "warning")
  );
  if (hasWarning) return "warning";
  return "valid";
}

/** Convert a URL to a file path within the ZIP. */
function urlToFilePath(url: string): string {
  let path: string;
  try {
    const parsed = new URL(url);
    path = parsed.pathname;
  } catch {
    path = url;
  }

  // Normalize: strip leading slash, ensure trailing index.json
  path = path.replace(/^\//, "").replace(/\/$/, "");
  if (!path) return "index.json";
  return `${path}/index.json`;
}

/** Wrap JSON-LD in a script tag for HTML embedding. */
function wrapInScriptTag(jsonLd: Record<string, unknown>): string {
  return `<script type="application/ld+json">\n${JSON.stringify(jsonLd, null, 2)}\n</script>`;
}

/** Escape a CSV field value. */
function csvEscape(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/**
 * Build a ZIP archive from assembly results.
 * Returns a readable stream of the ZIP content.
 *
 * @param jobId - Job identifier for the ZIP filename prefix
 * @param results - Assembly outputs to include
 * @returns ReadableStream of the ZIP archive
 */
export function buildExportZipStream(
  jobId: string,
  results: AssemblyOutput[]
): Readable {
  const archive = archiver("zip", { zlib: { level: 6 } });
  const passthrough = new PassThrough();
  archive.pipe(passthrough);

  const prefix = `forge-export-${jobId}`;

  // Generate manifest CSV
  const csvRows = ["URL,Page Type,Validation Status,Schema Types,Has Existing Conflict"];
  for (const result of results) {
    const status = getStatus(result);
    const schemaTypes = result.schemas.map((s) => {
      const type = String(s.jsonLd["@type"] || s.schemaType);
      return type;
    }).join(";");

    csvRows.push([
      csvEscape(result.url),
      csvEscape(result.pageType),
      csvEscape(status),
      csvEscape(schemaTypes),
      csvEscape(String(result.hasConflict)),
    ].join(","));
  }
  archive.append(csvRows.join("\n"), { name: `${prefix}/manifest.csv` });

  // Generate schema files
  for (const result of results) {
    if (result.schemas.length === 0) continue;

    const filePath = urlToFilePath(result.url);
    const entities = result.schemas.map((s) => s.jsonLd);
    const graphObj = wrapInGraph(entities);
    const content = wrapInScriptTag(graphObj);

    archive.append(content, { name: `${prefix}/schema/${filePath}` });
  }

  archive.finalize();

  return passthrough;
}
