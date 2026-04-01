# Forge Technical Design Document

**Version:** 1.0
**Last Updated:** March 2026
**Parent Document:** Forge Architecture Specification v1.3

This document translates the architecture specification into implementable technical decisions. It defines the monorepo structure, API routes, worker configuration, shared interfaces, environment variables, and development setup procedures.

---

## 1. Monorepo Structure

Forge uses a Turborepo monorepo with three packages: the Next.js application, the Cloudflare Worker, and a shared engine package.

```
forge/
├── turbo.json
├── package.json
├── .env.example
├── .gitignore
├── docs/
│   ├── technical-design.md          # This document
│   ├── architecture-spec-v1.3.docx  # Architecture specification
│   └── ...                          # Future docs (regex patterns, validation rules, etc.)
│
├── packages/
│   ├── engine/                      # Shared TypeScript library
│   │   ├── package.json             # name: @forge/engine
│   │   ├── tsconfig.json
│   │   └── src/
│   │       ├── index.ts             # Public exports
│   │       ├── types/
│   │       │   ├── index.ts
│   │       │   ├── classification.ts    # ClassifiedURL, PageType enum
│   │       │   ├── extraction.ts        # ExtractionResult, ExtractedFields
│   │       │   ├── assembly.ts          # AssemblyInput, AssemblyOutput, GeneratedSchema
│   │       │   ├── job.ts               # JobMeta, JobPhase, JobProgress
│   │       │   └── validation.ts        # ValidationResult, ValidationRule, Severity
│   │       ├── classifier/
│   │       │   ├── index.ts
│   │       │   ├── regex-patterns.ts    # Vertical-specific regex pattern definitions
│   │       │   ├── pattern-matcher.ts   # Confidence-scored pattern matching logic
│   │       │   ├── url-tree.ts          # URL hierarchy builder (parent-wins)
│   │       │   └── exclusion-filter.ts  # Sitemap URL exclusion filter
│   │       ├── assembler/
│   │       │   ├── index.ts
│   │       │   ├── rules/
│   │       │   │   ├── home-services.ts
│   │       │   │   └── legal.ts
│   │       │   ├── templates/
│   │       │   │   ├── organization.ts
│   │       │   │   ├── local-business.ts
│   │       │   │   ├── service.ts
│   │       │   │   ├── legal-service.ts
│   │       │   │   ├── person-attorney.ts
│   │       │   │   └── breadcrumb-list.ts
│   │       │   ├── parent-wins.ts
│   │       │   └── subtype-lookup.ts    # LocalBusiness subtype mapping
│   │       ├── validator/
│   │       │   ├── index.ts
│   │       │   ├── structural.ts        # JSON syntax, @context/@type checks
│   │       │   ├── specification.ts     # Google Rich Results rule checks
│   │       │   └── rules.json           # Versioned validation rule config
│   │       └── utils/
│   │           ├── hmac.ts              # HMAC token generation/verification
│   │           ├── sitemap-parser.ts    # XML sitemap parsing with index support
│   │           └── url-utils.ts         # URL normalization, slug parsing
│   │
│   ├── web/                         # Next.js application
│   │   ├── package.json             # name: @forge/web
│   │   ├── next.config.ts
│   │   ├── tsconfig.json
│   │   ├── public/
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   ├── globals.css                  # Tailwind v4: @import "tailwindcss"; @theme { ... }
│   │   │   │   ├── layout.tsx
│   │   │   │   ├── page.tsx                     # Landing / input wizard
│   │   │   │   ├── jobs/
│   │   │   │   │   └── [id]/
│   │   │   │   │       └── page.tsx             # Review UI (progress + results)
│   │   │   │   └── api/
│   │   │   │       └── jobs/
│   │   │   │           ├── route.ts             # POST: create job
│   │   │   │           └── [id]/
│   │   │   │               ├── status/
│   │   │   │               │   └── route.ts     # GET: poll job status
│   │   │   │               ├── extraction-callback/
│   │   │   │               │   └── route.ts     # POST: CF Worker callback
│   │   │   │               ├── classified/
│   │   │   │               │   └── route.ts     # GET: fetch classification results
│   │   │   │               ├── extraction/
│   │   │   │               │   └── [chunk]/
│   │   │   │               │       └── route.ts # GET: fetch extraction chunk
│   │   │   │               ├── assembly/
│   │   │   │               │   └── route.ts     # GET: fetch assembly results
│   │   │   │               ├── reprocess/
│   │   │   │               │   └── route.ts     # POST: selective re-extraction
│   │   │   │               └── export/
│   │   │   │                   └── route.ts     # GET: bulk ZIP export
│   │   │   ├── components/
│   │   │   │   ├── ui/                          # shadcn/ui components
│   │   │   │   ├── input-wizard/
│   │   │   │   │   ├── domain-input.tsx
│   │   │   │   │   ├── exclusion-editor.tsx
│   │   │   │   │   ├── filtering-summary.tsx
│   │   │   │   │   └── options-panel.tsx
│   │   │   │   ├── progress/
│   │   │   │   │   ├── phase-indicator.tsx
│   │   │   │   │   ├── progress-bar.tsx
│   │   │   │   │   └── eta-display.tsx
│   │   │   │   ├── review/
│   │   │   │   │   ├── summary-bar.tsx
│   │   │   │   │   ├── grouped-summary.tsx
│   │   │   │   │   ├── page-tree.tsx
│   │   │   │   │   ├── page-row.tsx
│   │   │   │   │   ├── schema-detail.tsx
│   │   │   │   │   ├── schema-editor.tsx
│   │   │   │   │   ├── json-editor.tsx
│   │   │   │   │   ├── comparison-view.tsx
│   │   │   │   │   ├── confidence-badge.tsx
│   │   │   │   │   ├── validation-badge.tsx
│   │   │   │   │   ├── page-type-select.tsx
│   │   │   │   │   ├── filter-bar.tsx
│   │   │   │   │   ├── pagination.tsx
│   │   │   │   │   └── report-issue-modal.tsx
│   │   │   │   └── export/
│   │   │   │       ├── copy-button.tsx
│   │   │   │       └── bulk-export-button.tsx
│   │   │   ├── hooks/
│   │   │   │   ├── use-job-polling.ts
│   │   │   │   ├── use-lazy-chunk.ts
│   │   │   │   └── use-schema-editor.ts
│   │   │   └── lib/
│   │   │       ├── blob-client.ts               # Vercel Blob read/write helpers
│   │   │       ├── orchestrator.ts              # Phase execution coordinator
│   │   │       ├── llm-client.ts                # Gemini API wrapper
│   │   │       ├── slack-webhook.ts             # Feedback + notification sender
│   │   │       └── zip-builder.ts               # Bulk export ZIP generation
│   │   └── __tests__/
│   │       ├── api/                             # API route tests
│   │       └── components/                      # Component tests
│   │
│   └── worker/                      # Cloudflare Worker
│       ├── package.json             # name: @forge/worker
│       ├── wrangler.jsonc
│       ├── tsconfig.json
│       └── src/
│           ├── index.ts             # Worker entry point, route handler
│           ├── extractor.ts         # Main extraction orchestrator
│           ├── handlers/
│           │   ├── business-info.ts     # NAP, hours, business name handlers
│           │   ├── service-info.ts      # Service name, description handlers
│           │   ├── attorney-info.ts     # Attorney profile handlers
│           │   ├── breadcrumb.ts        # Breadcrumb extraction handler
│           │   ├── existing-schema.ts   # JSON-LD script tag parser
│           │   └── social-links.ts      # sameAs link extraction
│           ├── confidence.ts        # Confidence score assignment
│           ├── callback.ts          # POST results back to Vercel
│           └── __tests__/
│               └── handlers/        # Handler unit tests
```

### Package Dependencies

```
@forge/web     depends on  @forge/engine
@forge/worker  depends on  @forge/engine
@forge/engine  has zero external dependencies (pure TypeScript)
```

### Turborepo Configuration

```json
// turbo.json
{
  "$schema": "https://turbo.build/schema.json",
  "pipeline": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": [".next/**", "dist/**"]
    },
    "dev": {
      "cache": false,
      "persistent": true
    },
    "test": {
      "dependsOn": ["^build"]
    },
    "lint": {},
    "typecheck": {
      "dependsOn": ["^build"]
    }
  }
}
```

---

## 2. API Route Specifications

All API routes live under `/api/jobs/` in the Next.js application. Responses use standard JSON. No authentication is required (internal network tool).

### POST /api/jobs

Creates a new schema generation job.

**Request Body:**
```typescript
{
  domain: string;               // "example.com" or full sitemap URL
  vertical?: "home_services" | "legal" | "auto_detect";  // default: "auto_detect"
  exclusionPatterns?: string[]; // overrides default exclusion list
  browserRendering?: boolean;   // default: false
  llmEnrichment?: boolean;      // default: true
  notifyOnComplete?: boolean;   // default: false
  slackChannel?: string;        // required if notifyOnComplete is true
}
```

**Response (201):**
```typescript
{
  jobId: string;        // UUID v4
  status: "discovery";  // initial phase
  createdAt: string;    // ISO 8601
}
```

**Behavior:**
1. Validate input (domain format, exclusion patterns)
2. Generate job ID (UUID v4)
3. Write initial metadata blob to `{jobId}/meta`
4. Trigger discovery phase (invoke phase-1 serverless function)
5. Return job ID immediately

---

### GET /api/jobs/{id}/status

Polls current job status. This is the primary polling endpoint.

**Response (200):**
```typescript
{
  jobId: string;
  phase: "discovery" | "classification" | "extraction" | "assembly" | "validation" | "complete" | "failed";
  progress: {
    totalUrls: number;          // total found in sitemap
    filteredUrls: number;       // removed by exclusion filter
    actionableUrls: number;     // proceeding to classification
    classifiedCount: number;    // URLs classified so far
    extractedCount: number;     // URLs extracted so far
    extractionFailedCount: number;
    assembledCount: number;
    validCount: number;
    warningCount: number;
    errorCount: number;
    skippedCount: number;
  };
  startedAt: string;
  updatedAt: string;
  estimatedSecondsRemaining?: number;
  error?: string;               // populated if phase is "failed"
  filteringSummary?: {          // populated after discovery phase
    totalFound: number;
    excludedByPattern: Record<string, number>;  // pattern -> count
    actionable: number;
  };
}
```

**Behavior:**
1. Read `{jobId}/meta` from Vercel Blob
2. Return current phase and progress
3. Response is always fast (<100ms) because metadata blob is small

---

### POST /api/jobs/{id}/extraction-callback

Receives extraction results from CF Worker. Authenticated via HMAC.

**Request Headers:**
```
X-Forge-HMAC: <hmac-sha256-token>
```

**Request Body:**
```typescript
{
  jobId: string;
  chunkIndex: number;
  results: ExtractionResult[];  // from @forge/engine types
}
```

**Response (200):**
```typescript
{ received: true, chunkIndex: number }
```

**Response (401):**
```typescript
{ error: "Invalid HMAC token" }
```

**Behavior:**
1. Recompute expected HMAC from jobId + chunkIndex + shared secret
2. Reject if token does not match
3. Write results to `{jobId}/extraction/chunk-{chunkIndex}`
4. Update `{jobId}/meta` progress counts (extractedCount, extractionFailedCount)
5. If all chunks received, trigger assembly phase

---

### GET /api/jobs/{id}/classified

Returns classification results for display in the review UI.

**Response (200):**
```typescript
{
  classifications: ClassifiedURL[];
  vertical: "home_services" | "legal";
}
```

**Behavior:**
1. Read `{jobId}/classified` from Blob
2. Return parsed content

---

### GET /api/jobs/{id}/extraction/{chunk}

Returns extraction results for a specific chunk. Used for lazy-loading in paginated review UI.

**URL Parameters:**
- `chunk`: integer chunk index (0-based)

**Response (200):**
```typescript
{
  chunkIndex: number;
  results: ExtractionResult[];
}
```

---

### GET /api/jobs/{id}/assembly

Returns assembly results (generated schema per page).

**Query Parameters:**
- `page`: integer (0-based, default 0) - pagination offset
- `pageSize`: integer (default 50, max 100)
- `pageType`: PageType filter (optional)
- `status`: "valid" | "warning" | "error" | "skipped" (optional)
- `search`: string URL search filter (optional)

**Response (200):**
```typescript
{
  totalCount: number;
  page: number;
  pageSize: number;
  results: AssemblyOutput[];
}
```

---

### POST /api/jobs/{id}/reprocess

Triggers selective re-extraction for specific URLs.

**Request Body:**
```typescript
{
  urls: string[];               // URLs to re-extract
  browserRendering?: boolean;   // override for this batch
}
```

**Response (202):**
```typescript
{
  reprocessingCount: number;
  estimatedSeconds: number;
}
```

**Behavior:**
1. Dispatch the specified URLs to CF Worker as a new extraction chunk
2. On callback, update the affected extraction chunk blob(s)
3. Re-run assembly and validation for affected URLs only
4. Update metadata blob progress counts

---

### GET /api/jobs/{id}/export

Generates and returns a ZIP file for bulk export.

**Query Parameters:**
- `pageType`: PageType filter (optional)
- `status`: "valid" | "warning" | "error" (optional)
- `format`: "zip" (default, future: "csv")

**Response (200):**
- Content-Type: application/zip
- Content-Disposition: attachment; filename="forge-export-{jobId}.zip"

**ZIP Structure:**
```
forge-export-{jobId}/
├── manifest.csv              # URL, page type, validation status, schema types
├── schema/
│   ├── homepage/
│   │   └── index.json        # JSON-LD for homepage
│   ├── service-areas/
│   │   ├── phoenix/
│   │   │   └── index.json
│   │   ├── miami/
│   │   │   └── index.json
│   │   └── ...
│   ├── services/
│   │   ├── pest-control/
│   │   │   └── index.json
│   │   └── ...
│   └── ...
```

---

## 3. Cloudflare Worker Configuration

### wrangler.jsonc (recommended format as of Wrangler 4.x)

```jsonc
// wrangler.jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "forge-extractor",
  "main": "src/index.ts",
  "compatibility_date": "2026-03-01",
  "account_id": "${CF_ACCOUNT_ID}",

  // Paid plan required for 1,000 subrequest limit
  // Free tier caps at 6 subrequests per invocation

  "vars": {
    "MAX_CONCURRENT_FETCHES": "20",
    "FETCH_TIMEOUT_MS": "5000",
    "CHUNK_SIZE": "50"
  },

  // Source maps for meaningful stack traces in logs
  "upload_source_maps": true

  // Secrets (set via wrangler secret put):
  // HMAC_SECRET - shared with Vercel for callback authentication
  // CALLBACK_BASE_URL - e.g., https://forge.vercel.app/api/jobs

  // Browser rendering (optional, for SPA fallback):
  // "browser": { "binding": "BROWSER" }
}
```

### Worker Entry Point

```typescript
// src/index.ts
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method !== "POST") {
      return new Response("Method not allowed", { status: 405 });
    }

    const url = new URL(request.url);

    if (url.pathname === "/extract") {
      return handleExtraction(request, env);
    }

    return new Response("Not found", { status: 404 });
  },
};
```

### Worker Request/Response Contract

**POST /extract**

Request:
```typescript
{
  jobId: string;
  chunkIndex: number;
  hmacToken: string;
  callbackUrl: string;          // full URL for result POST
  urls: ClassifiedURL[];        // from @forge/engine
  browserRendering?: boolean;
}
```

The Worker does NOT return results in the response. It returns immediately with an acknowledgment, processes the extraction asynchronously using `ctx.waitUntil()`, and POSTs results to the callback URL when complete.

Response (202):
```typescript
{ accepted: true, chunkIndex: number, urlCount: number }
```

---

## 4. Shared TypeScript Interfaces

All interfaces live in `packages/engine/src/types/`. These are the canonical data contracts referenced in the architecture specification Section 2.4.

### classification.ts

```typescript
export enum PageType {
  HOMEPAGE = "homepage",
  SERVICE_AREA_PARENT = "service_area_parent",
  SERVICE_AREA_CHILD = "service_area_child",
  SERVICE_LINE = "service_line",
  ATTORNEY_PROFILE = "attorney_profile",
  PRACTICE_AREA = "practice_area",
  LOCATION_PAGE = "location_page",
  UTILITY = "utility",
  UNCLASSIFIED = "unclassified",
}

export enum ClassificationMethod {
  REGEX = "regex",
  LLM = "llm",
  MANUAL = "manual",
}

export enum Vertical {
  HOME_SERVICES = "home_services",
  LEGAL = "legal",
  UNKNOWN = "unknown",
}

export interface ClassifiedURL {
  url: string;
  pageType: PageType;
  confidence: number;           // 0-1
  method: ClassificationMethod;
  inheritsFrom?: string;        // parent URL for parent-wins rule
  pageTitle?: string;           // fetched during classification
  metaDescription?: string;     // fetched during classification
}
```

### extraction.ts

```typescript
export interface ExtractedField {
  value: string | null;
  confidence: number;           // 0-1
  source: ExtractionSource;
}

export enum ExtractionSource {
  EXISTING_SCHEMA = "existing_schema",       // 0.95
  SEMANTIC_HTML = "semantic_html",           // 0.85
  CSS_SELECTOR = "css_selector",             // 0.70
  TEXT_PATTERN = "text_pattern",             // 0.55
  LLM_ENRICHED = "llm_enriched",             // 0.50
}

export interface ExtractedFields {
  businessName: ExtractedField;
  streetAddress: ExtractedField;
  city: ExtractedField;
  state: ExtractedField;
  zip: ExtractedField;
  phone: ExtractedField;
  hours: ExtractedField;
  serviceDescription: ExtractedField;
  serviceName: ExtractedField;
  attorneyName: ExtractedField;
  attorneyTitle: ExtractedField;
  attorneyImageUrl: ExtractedField;
  breadcrumbs: ExtractedField;   // JSON stringified array
  socialLinks: ExtractedField;   // JSON stringified array
}

export enum ExtractionErrorCode {
  TIMEOUT = "timeout",
  BLOCKED = "blocked",
  NOT_FOUND = "not_found",
  PARSE_ERROR = "parse_error",
  NETWORK_ERROR = "network_error",
}

export interface ExtractionResult {
  url: string;
  success: boolean;
  errorMessage?: string;
  errorCode?: ExtractionErrorCode;
  fields: ExtractedFields;
  existingSchema: Record<string, unknown>[]; // parsed JSON-LD blocks
  extractedAt: string;           // ISO 8601
}
```

### assembly.ts

```typescript
export interface AssemblyInput {
  classified: ClassifiedURL;
  extraction: ExtractionResult;
  verticalConfig: VerticalConfig;
}

export interface VerticalConfig {
  vertical: Vertical;
  businessSubtype?: string;      // from subtype lookup
}

export interface GeneratedSchema {
  schemaType: string;            // e.g., "LocalBusiness", "Service"
  jsonLd: Record<string, unknown>;
  validation: ValidationResult;
}

export interface AssemblyOutput {
  url: string;
  pageType: PageType;
  schemas: GeneratedSchema[];
  existingSchema: Record<string, unknown>[];
  hasConflict: boolean;          // existing schema of same @type found
}
```

### job.ts

```typescript
export type JobPhase =
  | "discovery"
  | "classification"
  | "extraction"
  | "assembly"
  | "validation"
  | "complete"
  | "failed";

export interface JobProgress {
  totalUrls: number;
  filteredUrls: number;
  actionableUrls: number;
  classifiedCount: number;
  extractedCount: number;
  extractionFailedCount: number;
  assembledCount: number;
  validCount: number;
  warningCount: number;
  errorCount: number;
  skippedCount: number;
}

export interface FilteringSummary {
  totalFound: number;
  excludedByPattern: Record<string, number>;
  actionable: number;
}

export interface JobMeta {
  jobId: string;
  phase: JobPhase;
  progress: JobProgress;
  domain: string;
  vertical: Vertical;
  startedAt: string;
  updatedAt: string;
  completedAt?: string;
  error?: string;
  filteringSummary?: FilteringSummary;
  config: {
    exclusionPatterns: string[];
    browserRendering: boolean;
    llmEnrichment: boolean;
    notifyOnComplete: boolean;
    slackChannel?: string;
  };
  extraction: {
    totalChunks: number;
    completedChunks: number;
    chunkSize: number;
  };
}
```

### validation.ts

```typescript
export enum Severity {
  ERROR = "error",
  WARNING = "warning",
  INFO = "info",
}

export interface ValidationRule {
  id: string;
  schemaType: string;           // e.g., "LocalBusiness", "*" for all
  property: string;             // e.g., "name", "address.streetAddress"
  check: "required" | "recommended" | "format" | "uniqueness";
  severity: Severity;
  message: string;
  formatPattern?: string;       // regex for format checks
}

export interface ValidationIssue {
  ruleId: string;
  severity: Severity;
  property: string;
  message: string;
}

export interface ValidationResult {
  valid: boolean;               // true if no errors (warnings OK)
  issues: ValidationIssue[];
}
```

---

## 5. Vercel Blob Key Schema

All Blob keys are prefixed with `forge/` to namespace within the Vercel Blob bucket.

```
forge/{jobId}/meta                       # JobMeta object (< 5KB)
forge/{jobId}/classified                 # ClassifiedURL[] (written once)
forge/{jobId}/extraction/chunk-{n}       # ExtractionResult[] per chunk (50 URLs each)
forge/{jobId}/assembly                   # AssemblyOutput[] (or chunked for enterprise)
forge/{jobId}/validation                 # ValidationResult[] indexed by URL
```

### Lifecycle

- All blobs created with 7-day TTL via Vercel Blob's `expiresAt` option
- No manual cleanup required
- Old jobs auto-expire

### Size Estimates

| Site Size | Actionable Pages | Meta Blob | Classified Blob | Extraction Blobs | Assembly Blob |
|-----------|-----------------|-----------|-----------------|------------------|---------------|
| Small     | 50              | ~2KB      | ~15KB           | 1 chunk, ~100KB  | ~150KB        |
| Medium    | 200             | ~3KB      | ~60KB           | 4 chunks, ~400KB | ~600KB        |
| Large     | 2,000           | ~4KB      | ~600KB          | 40 chunks, ~4MB  | ~6MB          |
| Enterprise| 5,000           | ~5KB      | ~1.5MB          | 100 chunks, ~10MB| ~15MB         |

Meta blob stays under 5KB at all scales. This is the only blob read on every poll.

---

## 6. Environment Variables

### Vercel (packages/web/.env)

```bash
# Vercel Blob
BLOB_READ_WRITE_TOKEN=          # Vercel Blob access token

# Cloudflare Worker
CF_WORKER_URL=                  # https://forge-extractor.<account>.workers.dev
HMAC_SECRET=                    # Shared secret for callback authentication

# LLM
GEMINI_API_KEY=                 # Google Gemini API key (LLM classification fallback)

# Slack
SLACK_FEEDBACK_WEBHOOK_URL=     # #forge-feedback channel webhook
SLACK_NOTIFICATION_WEBHOOK_URL= # Job completion notifications

# App
NEXT_PUBLIC_APP_URL=            # https://forge.vercel.app (for callback URL construction)
```

### Cloudflare Worker (wrangler secrets)

```bash
# Set via: wrangler secret put <NAME>
HMAC_SECRET                     # Must match Vercel HMAC_SECRET
CALLBACK_BASE_URL               # https://forge.vercel.app/api/jobs
```

---

## 7. Development Setup

### Prerequisites

- Node.js 20.9+ (minimum required by Next.js 16)
- npm 10+ or pnpm 9+
- Wrangler CLI (`npm install -g wrangler`)
- Vercel CLI (`npm install -g vercel`)
- Turborepo (`npm install -g turbo`)

### Initial Setup

```bash
# Clone and install
git clone <repo-url> forge
cd forge
npm install

# Set up environment
cp .env.example packages/web/.env.local
# Fill in environment variables

# Link Vercel project
cd packages/web
vercel link
cd ../..

# Authenticate Wrangler
wrangler login
```

### Development Commands

```bash
# Run all packages in dev mode
turbo dev

# Run specific package
turbo dev --filter=@forge/web
turbo dev --filter=@forge/worker

# Build all
turbo build

# Run tests
turbo test

# Type check
turbo typecheck

# Lint
turbo lint
```

### Local Development Flow

1. `turbo dev` starts Next.js on localhost:3000 and Wrangler on localhost:8787
2. The web app's `.env.local` points `CF_WORKER_URL` to `http://localhost:8787`
3. The worker's callback URL points to `http://localhost:3000/api/jobs`
4. Vercel Blob works remotely even in local dev (requires `BLOB_READ_WRITE_TOKEN`)

### Deployment

```bash
# Deploy web (Vercel)
cd packages/web
vercel deploy --prod

# Deploy worker (Cloudflare)
cd packages/worker
wrangler deploy
```

### Branch Strategy

- `main` - production, deploys to Vercel + CF Workers
- `dev` - integration branch, Vercel preview deploys
- `feature/*` - feature branches, Vercel preview deploys
- All PRs require passing `turbo typecheck` and `turbo test`

---

## 8. Key Implementation Notes

### Orchestration Phase Execution

Each phase runs as a separate serverless function invocation to stay within the 60-second timeout. Phase transitions use a simple pattern:

```typescript
// After completing a phase:
async function triggerNextPhase(jobId: string, nextPhase: JobPhase) {
  // Update metadata blob
  await updateJobMeta(jobId, { phase: nextPhase });

  // Invoke next phase via internal API call
  await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/jobs/${jobId}/phases/${nextPhase}`, {
    method: "POST",
    headers: { "x-internal-trigger": "true" },
  });
}
```

Phase execution routes (POST /api/jobs/{id}/phases/{phase}) are internal-only endpoints that perform the work for each phase. They are not documented in the public API because they are only called by the orchestrator, never by the frontend.

### HMAC Token Generation

```typescript
// packages/engine/src/utils/hmac.ts
import { createHmac } from "crypto";

export function generateHmacToken(
  jobId: string,
  chunkIndex: number,
  secret: string
): string {
  return createHmac("sha256", secret)
    .update(`${jobId}:${chunkIndex}`)
    .digest("hex");
}

export function verifyHmacToken(
  token: string,
  jobId: string,
  chunkIndex: number,
  secret: string
): boolean {
  const expected = generateHmacToken(jobId, chunkIndex, secret);
  return token === expected;
}
```

Note: The Worker runs in a V8 isolate, not Node.js. Use `crypto.subtle` (Web Crypto API) instead of Node's `crypto` module in the Worker package. The engine package should export both implementations or use a platform-agnostic approach.

### Polling with Adaptive Backoff

```typescript
// packages/web/src/hooks/use-job-polling.ts
function useJobPolling(jobId: string) {
  const [interval, setInterval] = useState(2000);
  const elapsedRef = useRef(0);

  useEffect(() => {
    const timer = setInterval(() => {
      elapsedRef.current += interval;

      // Back off to 5s after 30 seconds of polling
      if (elapsedRef.current > 30000 && interval === 2000) {
        setInterval(5000);
      }

      fetchJobStatus(jobId);
    }, interval);

    return () => clearInterval(timer);
  }, [jobId, interval]);
}
```

### Lazy Chunk Loading

The review UI loads extraction/assembly data on demand as the user paginates:

```typescript
// packages/web/src/hooks/use-lazy-chunk.ts
function useLazyChunk(jobId: string, chunkIndex: number) {
  // Only fetch when the chunk is needed (user scrolls to those pages)
  // Cache in React state to avoid re-fetching
  // chunkIndex maps to pagination: page 0 = chunk 0, page 1 = chunk 1, etc.
}
```

### Web Crypto for CF Worker HMAC

```typescript
// packages/worker/src/hmac.ts (Worker-specific implementation)
export async function verifyHmac(
  token: string,
  jobId: string,
  chunkIndex: number,
  secret: string
): Promise<boolean> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(`${jobId}:${chunkIndex}`)
  );
  const expected = Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return token === expected;
}
```

---

## 9. Dependencies

### @forge/engine (packages/engine)

Zero external runtime dependencies. Dev dependencies only:
- `typescript` ^6.0.0
- `vitest` (testing)

### @forge/web (packages/web)

```json
{
  "dependencies": {
    "@forge/engine": "workspace:*",
    "@vercel/blob": "latest",
    "next": "^16.2.0",
    "react": "^19.2.0",
    "react-dom": "^19.2.0",
    "archiver": "latest",
    "fast-xml-parser": "latest"
  },
  "devDependencies": {
    "typescript": "^6.0.0",
    "@types/react": "latest",
    "@tailwindcss/vite": "^4.2.0",
    "tailwindcss": "^4.2.0",
    "vitest": "latest"
  }
}
```

Key dependency notes:
- `next` 16.2 uses Turbopack as the default bundler and includes AGENTS.md scaffolding
- `react` 19.2 includes the Activity API, useEffectEvent, and cacheSignal
- `tailwindcss` 4.2 uses CSS-first configuration via `@theme` directives (no `tailwind.config.js` needed), `@tailwindcss/vite` plugin for build integration, and OKLCH colors by default
- `typescript` 6.0 is the last JS-based release (TS 7.0 will be Go-based); use `^6.0.0` for stability
- `fast-xml-parser` for sitemap XML parsing (lightweight, no native deps)
- `archiver` for ZIP generation in the export route
- `@vercel/blob` for Blob storage operations
- shadcn/ui components installed via `npx shadcn@latest add <component>`

### @forge/worker (packages/worker)

```json
{
  "dependencies": {
    "@forge/engine": "workspace:*"
  },
  "devDependencies": {
    "typescript": "^6.0.0",
    "@cloudflare/workers-types": "latest",
    "wrangler": "latest",
    "vitest": "latest"
  }
}
```

The Worker has minimal dependencies. HTMLRewriter is built into the Workers runtime. No external HTML parsing libraries needed. Wrangler now recommends `wrangler.jsonc` as the configuration format (over `.toml`).
