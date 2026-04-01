# FORGE

**Automated Schema Generation Engine**

**Architecture & Technical Specification**

**v1.3 | March 2026**

SEO Strategy Team | Internal Tool

Author: Nick | Senior Ranking Strategist

---

## Changelog

| Version | Date | Changes |
|---------|------|---------|
| v1.0 | March 2026 | Initial architecture specification |
| v1.1 | March 2026 | Added failure modes (2.3), data contracts (2.4), existing schema detection (4.3), confidence model (4.4), Vercel Blob storage (8), review UI filtering (7.2), known limitations (11), recalibrated timeline (10) |
| v1.2 | March 2026 | Added async job orchestration (2.5), testing strategy (10.5), areaServed format (5.5), cost monitoring threshold (9.1), edit UI scope (7.2) |
| v1.3 | March 2026 | Added enterprise-scale support: URL exclusion filtering at parse time (3.0), chunked Blob storage replacing monolithic JobState (2.5), paginated review UI with grouped summary view (7.2), callback authentication (2.5), updated performance targets for 2,000+ page sites (4.5), completion notifications (7.1), selective re-processing (7.2) |

---

## 1. Executive Summary

Forge is an automated schema markup generation engine designed to eliminate the manual, time-intensive process of creating JSON-LD structured data for client websites. By intelligently parsing sitemaps, classifying page types, and extracting DOM content, Forge can generate production-ready schema for an entire site in seconds to minutes, depending on site size.

The tool targets home services and legal verticals in v1, supporting the page taxonomies and schema types most commonly deployed across Scorpion-managed client sites. It is designed to handle sites ranging from 50-page local businesses to 5,000+ page enterprise/franchise accounts. It is built for non-technical users (Account Managers and strategists) and outputs validated, copy-ready JSON-LD blocks alongside bulk export functionality.

### Problem Statement

- Schema markup is manually created per page via JSON-LD blocks, with no standardized tooling
- A 40-location pest control site with 6 service lines can require 240+ individual schema blocks; enterprise/franchise accounts can exceed 2,000+ actionable pages
- Manual creation is error-prone, inconsistent across strategists, and does not scale to VIP/enterprise accounts
- No validation step exists before deployment, leading to rich result eligibility issues
- Sites with existing (often incorrect) schema have no detection or conflict resolution workflow

### Value Proposition

- Reduce schema creation time from hours to seconds/minutes per site, even at enterprise scale
- Ensure consistency and correctness through rule-based generation with pre-output validation
- Detect and surface existing schema to prevent deployment conflicts
- Enable non-technical team members to generate schema without SEO expertise
- Provide a scalable foundation for additional verticals and schema types

---

## 2. System Architecture

Forge operates as a three-layer system: a Next.js application layer handling UI and orchestration, a Cloudflare Worker compute layer handling parallel DOM extraction, and a schema engine core performing classification, assembly, and validation. Jobs are processed asynchronously with chunked storage to support sites from 50 to 5,000+ pages without performance degradation (see Section 2.5).

### 2.1 Architecture Layers

| Layer | Technology | Responsibility |
|-------|-----------|---------------|
| Application | Next.js 14+ (App Router) on Vercel | UI, job orchestration, schema review/export, API routing |
| Compute | Cloudflare Workers | Parallel DOM fetching, HTMLRewriter-based content extraction, payload minimization |
| Engine | TypeScript (shared monorepo package) | URL classification, schema template assembly, JSON-LD generation, validation |
| Storage | Vercel Blob (chunked) | Job metadata + per-phase result blobs with 7-day TTL |
| Feedback | Slack Webhook | Issue reporting from review UI to #forge-feedback channel |
| LLM | Gemini API | Fallback URL classification, description enrichment, vertical auto-detection |

**Why Cloudflare Workers for Compute**

The CF Worker layer is a deliberate cost optimization. Vercel serverless functions bill per invocation and per GB-second of execution time. A fan-out pattern fetching hundreds to thousands of pages with HTML parsing per job would accumulate significant Vercel compute costs at steady-state team usage. CF Workers at $5/month for 10M included requests eliminates extraction compute from the Vercel billing surface entirely. At enterprise scale (2,000-5,000 page jobs), this cost advantage is even more pronounced.

The CF Workers paid plan supports up to 1,000 subrequests per invocation. For enterprise-scale sites, extraction is automatically chunked across multiple Worker invocations (see Section 4.2).

### 2.2 System Flow

The end-to-end flow follows six sequential phases coordinated by the async job orchestration layer (Section 2.5). Each phase writes results to separate Vercel Blob keys, enabling progressive rendering and avoiding monolithic state objects that would degrade performance at enterprise scale.

1. **Sitemap Discovery & Filtering:** User inputs a domain or sitemap URL. The system auto-discovers /sitemap.xml, follows sitemap index references, and parses all child sitemaps. Blog and resource URLs are filtered out at parse time using the configurable exclusion list (Section 3.0). Output: filtered list of actionable URLs with counts showing total parsed vs. filtered.
2. **URL Classification:** Each actionable URL is classified into a page type bucket using the rule engine. URLs failing regex classification below the confidence threshold (0.8) are batched and sent to the LLM fallback with page titles and meta descriptions. Output: classified URL tree with type labels and confidence scores.
3. **DOM Extraction:** Classified URLs (excluding skipped types) are dispatched to the CF Worker in chunks of 50 for parallel content extraction. HTMLRewriter extracts structured fields. The Worker also detects and returns any existing JSON-LD schema found on each page. Results are written to Blob per chunk as they complete. Output: structured extraction payload per URL with confidence scores per field.
4. **Schema Assembly:** The schema engine applies vertical-specific rule modules to map each classified page + extracted data into JSON-LD templates. Parent-wins logic is enforced. Fields below the extraction confidence threshold are omitted with warnings. Output: JSON-LD blocks per page.
5. **Validation:** Each generated JSON-LD block is validated against Google Rich Results specifications using the versioned rule configuration. Warnings and errors are flagged per page. Output: validation status per schema block.
6. **Review & Export:** Results are presented in the review UI with paginated, filterable page listings showing generated schema, existing schema comparison, copy buttons, validation indicators, and bulk export. Output: strategist-approved schema ready for deployment.

### 2.3 Failure Modes & Degradation Strategy

Each phase has defined failure modes and degradation behavior. The system degrades gracefully rather than failing entirely, presenting partial results with clear status indicators.

| Phase | Failure Mode | Degradation Behavior |
|-------|-------------|---------------------|
| Sitemap Discovery | Sitemap returns 403/404/timeout | Prompt user to provide direct sitemap URL. If still failing, surface error with suggestion to check robots.txt or try again. |
| Sitemap Discovery | Sitemap index with broken child sitemaps | Parse available children, skip broken ones, report partial sitemap with count of failed children. |
| URL Classification | Regex confidence below 0.5 on >50% of URLs | Flag job as low-confidence, still proceed with LLM fallback. Surface classification summary for user review before extraction. |
| URL Classification | LLM API timeout or error | Skip LLM classification for affected URLs, mark them as Unclassified in the review UI. User can manually assign types. |
| DOM Extraction | Individual page fetch timeout (>5s) | Mark page as Extraction Failed with timeout reason. Continue processing remaining pages. Report partial results. |
| DOM Extraction | Bot detection / CAPTCHA / 403 on client site | Mark affected pages as Blocked. Surface recommendation to allowlist the Worker IP or use manual HTML upload fallback. |
| DOM Extraction | HTMLRewriter encounters malformed HTML | Fall back to regex-based extraction for affected fields. Mark extracted fields with lower confidence scores. |
| DOM Extraction | >30% of pages fail extraction | Flag job as degraded. Present available results with prominent warning banner. Suggest manual review. |
| Schema Assembly | Required fields missing from extraction | Generate partial schema with missing fields omitted. Flag with yellow warning in review UI showing which fields are absent. |
| LLM (any phase) | API rate limit or service outage | Queue affected items for retry (up to 3 attempts with exponential backoff). If all retries fail, proceed without LLM enrichment and flag affected items. |
| Validation | Schema block fails structural validation | Do not output the block. Flag as red error in review UI with specific failure reason. |

### 2.4 Data Contracts

All data flowing between system layers conforms to defined TypeScript interfaces maintained in the shared engine package within the monorepo.

**Classification Output:** The classifier produces a ClassifiedURL object per URL containing: the original URL string, the assigned PageType enum value (homepage, service_area_parent, service_area_child, service_line, attorney_profile, practice_area, location_page, blog, utility, unclassified), a confidence score (0-1), the classification method used (regex or llm), and an optional inherits_from field pointing to the parent URL for child pages under the parent-wins rule.

**Extraction Payload:** The CF Worker returns an ExtractionResult object per URL containing: the URL, a boolean success flag, an optional error message and error code if extraction failed, and an ExtractedFields object. ExtractedFields contains each extractable field (businessName, streetAddress, city, state, zip, phone, hours, serviceDescription, serviceName, attorneyName, attorneyTitle, attorneyImageUrl, breadcrumbs) as an object with a value (string or null) and a confidence score (0-1). It also includes an existingSchema field containing any JSON-LD blocks already present on the page as parsed objects.

**Assembly Output:** The schema assembler receives an AssemblyInput object containing: the ClassifiedURL, the ExtractionResult, and a VerticalConfig object specifying which vertical rule module to apply. The assembler returns an AssemblyOutput containing: the URL, an array of GeneratedSchema objects (each with a schemaType string, the JSON-LD object, and a validation result), and the existing schema from extraction for comparison.

### 2.5 Async Job Orchestration

Vercel Pro serverless functions have a maximum execution duration of 60 seconds. A full Forge job for an enterprise-scale site (2,000-5,000 pages) will far exceed this limit. Forge uses an async polling architecture with chunked storage to decouple job execution from the HTTP request lifecycle and support arbitrarily large sites.

**Chunked Blob Storage**

Instead of a monolithic JobState blob that grows linearly with page count, job data is split across multiple Vercel Blob keys organized by phase:

- **{jobId}/meta:** Lightweight job metadata (phase, progress counts, timestamps, error summary, notification preferences). Read on every poll request. Stays small (<5KB) regardless of site size.
- **{jobId}/classified:** Full ClassifiedURL[] array. Written once after phase 2 completes. Read once when the review UI loads.
- **{jobId}/extraction/chunk-{n}:** ExtractionResult[] for each chunk of 50 URLs. Written by the CF Worker callback as each chunk completes. Read on demand when the review UI paginates into that chunk's pages.
- **{jobId}/assembly:** Full AssemblyOutput[] array. Written once after phase 4 completes. For enterprise sites, this can also be chunked to match extraction chunks if needed.
- **{jobId}/validation:** Validation results indexed by URL. Written once after phase 5.

This pattern keeps the polling endpoint fast (it only reads the metadata blob), avoids reading/writing multi-megabyte JSON on every phase transition, and enables the review UI to lazy-load results per page rather than downloading the entire dataset upfront.

**Job Lifecycle**

1. **Job Initiation:** The frontend submits the domain/sitemap URL to POST /api/jobs. The API route validates input, generates a unique job ID, writes the initial metadata blob with phase set to 'discovery', and returns the job ID immediately. Response time: < 1 second.
2. **Phase Execution:** Each phase executes in its own serverless function, reads the metadata blob, performs its work, writes results to the appropriate phase-specific blob(s), updates the metadata blob with progress, and triggers the next phase function. Each individual phase stays well within the 60-second timeout.
3. **Progress Polling:** The frontend polls GET /api/jobs/{id}/status every 2 seconds. This endpoint reads only the metadata blob and returns current phase, progress counts (pages discovered, classified, extracted, assembled), and any errors. For jobs exceeding 30 seconds of elapsed time, the polling interval automatically backs off to 5 seconds.
4. **Progressive Rendering:** The frontend renders results as they become available. The classified URL tree appears after phase 2. During phase 3, extraction chunk completion events update the progress count in real time. The review UI loads extraction and assembly results lazily from their respective blobs as the user navigates pages.
5. **Completion & Notification:** When the final phase completes, the metadata phase is set to 'complete'. If the user opted into completion notifications (see Section 7.1), a Slack webhook fires to the user's channel or DM with the job link. The frontend stops polling and renders the full review screen.
6. **Failure:** If any phase fails fatally, the metadata phase is set to 'failed' with an error message. Partial results from completed phases are preserved in their respective blobs and remain accessible in the review UI.

**Extraction Phase Coordination**

The extraction phase dispatches classified URLs to the CF Worker in chunks of 50. Each chunk is a separate Worker invocation. For a 2,000-page site with 1,500 actionable (non-blog) URLs, this means 30 Worker invocations dispatched in parallel waves (configurable concurrency, default: 5 concurrent Worker invocations, each handling 20 concurrent page fetches internally).

The orchestration function uses a fire-and-callback pattern: each chunk dispatch includes the job ID, chunk index, and an HMAC authentication token. The CF Worker processes the chunk and POSTs results back to a Vercel callback endpoint (POST /api/jobs/{id}/extraction-callback). The callback route verifies the HMAC token, writes the chunk results to {jobId}/extraction/chunk-{n}, and updates the metadata blob's progress counts. If a Worker does not respond within 45 seconds, the orchestration function retries the chunk once, then marks remaining pages in that chunk as extraction failed.

**Callback Authentication**

The fire-and-callback pattern exposes a publicly-routable Vercel API endpoint that accepts extraction results. To prevent injection of fake results, each callback is authenticated with a job-specific HMAC token:

1. **Token generation:** When the orchestration function dispatches a chunk, it generates an HMAC-SHA256 token from the job ID + chunk index + a shared secret (stored as environment variables on both Vercel and CF Workers).
2. **Token inclusion:** The HMAC token is included in the dispatch payload sent to the CF Worker.
3. **Token verification:** The CF Worker echoes the token in the callback POST. The Vercel callback route recomputes the expected HMAC and rejects the request if it does not match.

This prevents external actors from writing arbitrary data into a running job's extraction results.

---

## 3. URL Filtering & Classification Engine

### 3.0 Sitemap URL Filtering

Before classification begins, the sitemap parser applies a configurable exclusion filter to remove URLs that will never receive schema markup. This reduces the working set significantly for sites with large blog or resource sections (a 15,000-page site may filter down to 2,000-4,000 actionable pages).

**Default Exclusion Patterns**

The following URL path patterns are excluded by default. These can be customized per-job via the input UI:

- `/blog/`, `/blog/*/` — All blog posts and blog index pages
- `/resources/`, `/resource/` — Resource libraries, guides, downloadables
- `/news/`, `/press/` — News and press release sections
- `/tag/`, `/tags/`, `/category/`, `/categories/` — Taxonomy archive pages
- `/author/`, `/authors/` — Author archive pages
- `/page/`, `/p/` — Pagination URLs
- `/search/` — Search result pages
- `/privacy-policy`, `/terms-of-service`, `/sitemap`, `/accessibility` — Legal/utility pages
- `/wp-content/`, `/wp-admin/`, `/feed/` — WordPress system URLs

**Filtering Behavior**

Filtering happens during sitemap parsing, before any URLs enter the classification pipeline. Filtered URLs are never stored, classified, or extracted. The input UI displays a filtering summary showing total URLs found in the sitemap, URLs filtered out (with a breakdown by exclusion pattern), and the actionable URL count that will proceed to classification. This gives the user immediate visibility into how much of the site Forge will process and allows them to adjust exclusion patterns if important pages are being filtered.

### 3.1 Page Type Taxonomy

| Page Type | Schema Generated | Example URLs |
|-----------|-----------------|-------------|
| Homepage | Organization + LocalBusiness (HQ) | `/`, `/home` |
| Service Area Parent | LocalBusiness (location NAP) | `/service-areas/phoenix/`, `/locations/miami/` |
| Service Area Child | None (inherits parent) | `/service-areas/phoenix/pest-control/` |
| Service Line | Service | `/services/pest-control/`, `/services/termite-treatment/` |
| Attorney Profile | Attorney (Person) | `/attorneys/jane-smith/`, `/our-team/john-doe/` |
| Practice Area | LegalService | `/practice-areas/personal-injury/` |
| Location Page | LocalBusiness (office NAP) | `/locations/downtown-office/` |
| Utility Page | Skipped | `/about/`, `/contact/` |

### 3.2 Classification Logic: Regex Pass

The regex classifier operates against URL path segments and applies vertical-specific pattern sets. Each pattern returns a confidence score (0-1). URLs scoring 0.8 or above are classified immediately. URLs scoring between 0.5 and 0.8 are classified but flagged for user review. URLs scoring below 0.5 are routed to the LLM fallback.

**Home Services Patterns**

- `/service-areas/{city}/` (no trailing segments beyond city) maps to Service Area Parent
- `/service-areas/{city}/{service}/` maps to Service Area Child (parent-wins suppression)
- `/services/{service}/` maps to Service Line
- `/locations/{location}/` maps to Location Page

**Legal Patterns**

- `/practice-areas/{area}/` maps to Practice Area
- `/attorneys/{name}/` or `/our-team/{name}/` maps to Attorney Profile
- `/locations/{office}/` or `/offices/{office}/` maps to Location Page

### 3.3 Classification Logic: LLM Fallback

URLs that fail regex classification below the 0.5 confidence threshold are batched (up to 50 per request) and sent to the LLM with the page title and meta description. Including meta descriptions alongside titles provides richer context for disambiguating flat-slug URLs like /phoenix-pest-control/.

The LLM is also used for initial vertical detection when the user inputs a domain without specifying the vertical.

LLM requests use a 10-second timeout with up to 3 retry attempts using exponential backoff (2s, 4s, 8s). If all retries fail, affected URLs are marked as Unclassified and the user can manually assign page types.

The LLM prompt design (system prompt, taxonomy definitions, structured JSON output format, and confidence calibration instructions) is a separate design artifact to be developed and tested during Phase 4.

---

## 4. DOM Extraction Layer (Cloudflare Workers)

The extraction layer is deployed as a Cloudflare Worker that receives chunks of 50 URLs with their classifications (conforming to ClassifiedURL[]) and returns structured extraction payloads (conforming to ExtractionResult[]). It uses HTMLRewriter for fast, streaming DOM parsing.

### 4.1 Extraction Fields by Page Type

| Field | Source (Priority Order) | Used By |
|-------|------------------------|---------|
| Business Name | 1. Existing JSON-LD  2. h1  3. meta og:site_name  4. Footer | Organization, LocalBusiness |
| Address | 1. Existing JSON-LD  2. Semantic `<address>` tags  3. Footer text patterns | LocalBusiness |
| Phone Number | 1. Existing JSON-LD  2. `tel:` href links  3. Header/footer text patterns | LocalBusiness |
| Operating Hours | 1. Existing JSON-LD  2. Structured hours section  3. Footer text | LocalBusiness |
| Service Description | 1. Meta description  2. First `<p>` in main content area | Service, LegalService |
| Service Name | 1. h1 text  2. Breadcrumb last segment | Service, LegalService |
| Attorney Name | 1. h1 text  2. Profile header element | Person (Attorney) |
| Attorney Title/Role | 1. Subtitle/designation element  2. Meta description | Person (Attorney) |
| Attorney Image URL | 1. Profile photo img src  2. og:image | Person (Attorney) |
| Breadcrumb Trail | 1. `nav[aria-label]` ol/ul  2. BreadcrumbList on page  3. `.breadcrumb` class | BreadcrumbList |
| Existing Schema | All `<script type="application/ld+json">` blocks parsed as JSON | Comparison view |

### 4.2 Worker Architecture

The CF Worker receives chunks of 50 classified URLs per invocation. Within each invocation, it fans out fetch requests with a configurable concurrency limit (default: 20, max: 50 per invocation). Each page fetch has a 5-second timeout. The Worker applies HTMLRewriter handlers specific to each page type and returns ExtractionResult[] conforming to the data contract.

For enterprise-scale sites, the Vercel orchestration layer dispatches multiple Worker invocations in parallel waves. Default configuration: 5 concurrent Worker invocations, each handling 50 URLs with 20 internal concurrent fetches. This processes up to 250 pages simultaneously. A 2,000-page site requires approximately 40 Worker invocations dispatched in 8 waves, completing extraction in approximately 2-3 minutes.

The CF Workers paid plan supports up to 1,000 subrequests per invocation, providing ample headroom for the 50-URL chunk size with 20 concurrent internal fetches.

For SPA/client-rendered sites, the Worker can optionally route through Cloudflare Browser Rendering. This is toggled per-job based on initial extraction quality: if the first 3 pages return fewer than 2 fields with confidence above 0.5, the system flags the job and suggests enabling browser rendering.

### 4.3 Existing Schema Detection

During DOM extraction, the Worker parses all `<script type="application/ld+json">` blocks found on each page. These are returned in the existingSchema field of ExtractionResult.

- **Conflict detection:** If existing schema of the same @type is found on a page where Forge generates new schema, the review UI displays a side-by-side comparison showing existing vs. generated.
- **Data enrichment:** Existing schema is used as the highest-priority source for extraction fields. If a page already has correct LocalBusiness schema with accurate NAP data, Forge uses those values rather than heuristic DOM extraction, resulting in higher-confidence output.

### 4.4 Extraction Confidence Model

Every extracted field carries a confidence score (0-1) based on the extraction source:

| Source | Confidence | Rationale |
|--------|-----------|-----------|
| Existing JSON-LD on page | 0.95 | Structured data already validated by a human |
| Semantic HTML element (`<address>`, `tel:` link) | 0.85 | Standard HTML semantics, high reliability |
| CSS selector pattern match (`.breadcrumb`, `.attorney-name`) | 0.70 | Common but not guaranteed across templates |
| Text pattern / regex extraction (phone from footer) | 0.55 | Heuristic, prone to false positives |
| LLM-enriched (description generation) | 0.50 | Generated content, not extracted from page |

**Confidence threshold:** Fields below 0.5 are omitted from generated schema and flagged as 'Missing' with a yellow warning. It is better to output incomplete schema with a warning than incorrect schema that gets deployed.

### 4.5 Performance Targets

| Metric | Target | Notes |
|--------|--------|-------|
| Per-page extraction (HTMLRewriter) | < 500ms | Excludes network latency |
| Per-page total (including fetch) | < 3 seconds | Includes 5s timeout ceiling |
| 50-page site (1 Worker, 20 concurrent) | < 15 seconds | Single Worker invocation |
| 200-page site (4 Workers, 20 concurrent each) | < 45 seconds | 4 invocations in 1 wave |
| 2,000-page site (40 Workers, 5 waves of 8) | ~2-3 minutes | 8 waves, 5 concurrent Workers/wave |
| 5,000-page site (100 Workers, 20 waves of 5) | ~5-8 minutes | Progressive results during processing |
| Browser rendering fallback | < 3 seconds/page | Only used when SPA detection triggers |

Total job time (including orchestration, assembly, and validation overhead) exceeds extraction time. For enterprise-scale jobs (2,000+ pages), users can opt into completion notifications (Section 7.1) and return to the results when processing finishes.

---

## 5. Schema Assembly Engine

The schema engine is a modular TypeScript library within the shared monorepo package. It maps classified pages + extracted DOM data into valid JSON-LD structured data using vertical-specific rule modules.

### 5.1 Supported Schema Types (v1)

| Schema Type | Vertical | Generated For |
|------------|----------|--------------|
| Organization | Both | Homepage only |
| LocalBusiness (or subtype) | Both | Service area parent pages, location pages, homepage |
| Service | Home Services | Service line pages |
| LegalService | Legal | Practice area pages |
| Person (Attorney) | Legal | Attorney profile pages |
| BreadcrumbList | Both | All classified pages with detected breadcrumb navigation |

### 5.2 Parent-Wins Rule

The parent-wins rule prevents duplicate LocalBusiness schema across service area hierarchies. When a URL tree contains a parent-child relationship (e.g., `/service-areas/phoenix/` and `/service-areas/phoenix/pest-control/`), only the parent receives LocalBusiness schema.

Implementation: After classification, the engine builds a URL tree and marks child service area pages with an inherits_from reference pointing to their parent URL. During assembly, pages with inherits_from set skip LocalBusiness generation entirely.

**Parent-Wins Scope and Limitations**

- **Index pages as parents:** If the detected parent is a hub/index page (e.g., `/service-areas/` with no city-specific content), its children become the effective parents and receive LocalBusiness schema.
- **Three-level hierarchies:** Known limitation in v1 (see Section 12). Sites like `/service-areas/arizona/phoenix/` require manual reclassification. Planned for v1.1.

### 5.3 Vertical Rule Modules

Each vertical has its own rule module file (e.g., `rules/home-services.ts`, `rules/legal.ts`) that exports template generator functions. Adding a new vertical requires creating a new rule module and registering it. Each generator receives the ClassifiedURL and ExtractionResult and returns a JSON-LD object or null.

### 5.4 LocalBusiness Subtype Detection

For home services, the engine assigns the most specific LocalBusiness subtype from schema.org via a lookup table. For multi-service companies, the most specific common ancestor in the type hierarchy is used. Fallback is LocalBusiness.

| Business Category | Schema.org Subtype |
|------------------|-------------------|
| Pest Control | PestControlService |
| HVAC / Heating & Cooling | HVACBusiness |
| Plumbing | Plumber |
| Electrical | Electrician |
| Roofing | RoofingContractor |
| Landscaping | LandscapingBusiness |
| General Contractor | GeneralContractor |
| Multi-service (no specific match) | HomeAndConstructionBusiness |
| Legal (any) | LegalService |

### 5.5 Recommended Properties

Beyond required properties, the schema engine populates recommended properties when extraction data is available with sufficient confidence:

- **areaServed:** Populated as a schema.org Place object for LocalBusiness on service area pages. Priority: (1) city from existing JSON-LD areaServed, (2) city from extracted address fields, (3) city parsed from URL slug with title-casing. Output: `{ "@type": "Place", "name": "Phoenix, AZ" }`. Geo coordinates planned for v2 via geocoding API.
- **sameAs:** Populated from detected social profile links (Facebook, LinkedIn, Yelp, BBB). Output as URL array.
- **priceRange:** Left empty with info-level suggestion in review UI.
- **hasOfferCatalog:** Generated for service line pages linking to specific offerings when detected.

---

## 6. Validation Layer

Every generated JSON-LD block is validated before presentation. Validation operates at two levels: structural (valid JSON-LD syntax, required fields) and specification (Google Rich Results eligibility).

### 6.1 Validation Rules as Data

Validation rules are maintained as a separate JSON configuration file within the monorepo. This allows independent updates when Google changes structured data requirements (typically quarterly). Each rule specifies target schema type, property, check type, and severity.

### 6.2 Validation Checks

| Check | Severity | Action on Failure |
|-------|----------|------------------|
| Valid JSON syntax | Error | Block not output. Flagged with parse error details. |
| @context and @type present | Error | Block not output. |
| Required properties populated | Warning | Output with warning badge showing missing fields. |
| Recommended properties present | Info | Suggestion shown for manual enrichment. |
| URL values are valid URLs | Warning | Field highlighted. |
| Phone format matches E.164 or local | Warning | Field highlighted with format suggestion. |
| No duplicate schema types on page | Error | Duplicates merged or flagged for resolution. |
| No conflict with existing schema | Warning | Side-by-side comparison displayed. |

### 6.3 Validation Status Indicators

- **Green (Valid):** All checks passed. Ready for deployment.
- **Yellow (Warning):** Generated with warnings. Strategist should review.
- **Red (Error):** Failed structural validation. Not output.
- **Gray (Skipped):** Page type is skip. No schema generated.

---

## 7. User Interface

The UI is designed for non-technical users and follows a three-step wizard pattern: Input, Review, Export. It must handle sites from 50 pages (local business) to 5,000+ pages (enterprise franchise) without degrading the user experience.

### 7.1 Step 1: Input

A single input field for domain or sitemap URL. Optional toggles:

- **Vertical override:** Auto-detect (default) or manual selection (home services, legal)
- **Browser rendering:** Off (default), toggled on for SPA sites
- **LLM enrichment:** On (default), can be disabled for faster processing
- **Exclusion pattern editor:** Pre-populated with default exclusion patterns (Section 3.0). User can add, remove, or modify patterns before submitting.
- **Completion notification:** Toggle to receive a Slack DM when the job finishes. Recommended for enterprise-scale sites where processing exceeds 2 minutes.

**Filtering Summary**

After sitemap parsing and before classification begins, the UI displays a filtering summary: total URLs found in sitemap, URLs excluded by each pattern (with expandable list), and the final actionable URL count. The user can adjust exclusion patterns and re-filter before proceeding to classification. This prevents accidental exclusion of important pages and sets expectations for job duration.

**Progress View**

While the job is processing, the UI displays the current phase with a progress bar, the count of pages discovered/classified/extracted, and progressive results as they become available. The classified URL tree renders after phase 2. During phase 3, extraction chunk completion events update the progress count. For enterprise jobs, estimated time remaining is calculated from average extraction time per chunk.

### 7.2 Step 2: Review

The review screen is the core of the user experience. It handles sites from 50 to 5,000+ pages through a combination of summary views, filtering, pagination, and lazy-loading.

**Summary Bar:** A fixed summary bar at the top displays aggregate stats: total actionable pages, valid schema count (green), warning count (yellow), error count (red), skipped count (gray), extraction failures, and pages with existing schema conflicts. Each stat is clickable and acts as a filter.

**Grouped Summary View (Enterprise Scale):** For jobs with more than 200 actionable pages, the default view is a grouped summary rather than a flat page tree. Pages are grouped by page type, with each group showing aggregate stats. Example: "Service Area Parent (847 pages): 812 valid, 30 warnings, 5 errors". Clicking a group expands it to show the paginated page list for that type. For jobs with fewer than 200 pages, the default view is the flat page tree (ungrouped).

**Filtering and Search:**

- Filter by page type: Dropdown or grouped summary drill-down
- Filter by validation status: Toggle buttons for Valid, Warning, Error, Skipped
- Search by URL: Free-text search filtering by URL path
- Filter by confidence: Toggle to highlight pages with any field below threshold
- Filter by existing schema: Toggle to show only pages with detected existing schema

**Pagination:** The page list is paginated at 50 rows per page. Extraction and assembly results are lazy-loaded from their respective Blob chunks as the user navigates to each page of results.

**Expanded Row (Schema Detail):** Clicking a row expands it to show: syntax-highlighted JSON-LD with one-click copy button per block, validation details, existing vs. generated schema comparison (if existing schema detected), and confidence indicators per field.

**Edit Capabilities:**

- **Field-level editing (default):** Schema presented as structured form with labeled inputs and dropdowns for constrained values.
- **Raw JSON toggle:** Switches to syntax-highlighted JSON-LD editor for strategists. Validated on blur.
- **Page type reclassification:** Dropdown to change assigned type. Triggers instant schema regeneration with old vs. new diff.

**Selective Re-Processing:** For enterprise-scale jobs where a subset of pages have extraction failures or low-confidence results, the review UI supports selective re-processing. The user can select individual pages or bulk-select by filter and trigger re-extraction for only those pages.

**Feedback Loop:** Each expanded row includes a 'Report Issue' button firing a Slack webhook to #forge-feedback with URL, generated schema, issue type (wrong classification, incorrect data, missing field, other), and user notes.

### 7.3 Step 3: Export

- **Per-page copy:** Copy individual JSON-LD blocks from expanded rows.
- **Bulk export:** Download ZIP of all JSON-LD blocks organized by URL path, with manifest CSV mapping each file to its target URL, page type, and validation status.
- **Filtered export:** Export only pages matching the current filter.

---

## 8. Tech Stack Summary

| Component | Technology | Rationale |
|-----------|-----------|-----------|
| Framework | Next.js 14+ (App Router) | Team familiarity, Vercel-native, API routes for orchestration |
| Hosting | Vercel (Pro) | Zero-config deploys, serverless functions, edge middleware |
| Compute | Cloudflare Workers (Paid) | Cost optimization: $5/mo flat vs. variable Vercel compute |
| UI | shadcn/ui + Tailwind CSS | Consistent with Atlas design system |
| Storage | Vercel Blob (chunked) | Per-phase result blobs with 7-day TTL. No size limits. Lazy-loadable. |
| Feedback | Slack Webhook | Issue reporting to #forge-feedback |
| Validation Rules | JSON config (versioned) | Independently updatable for Google spec changes |
| LLM | Gemini API | Classification fallback, enrichment, vertical detection |
| Language | TypeScript (monorepo) | Type safety across all layers, shared interfaces |

---

## 9. Infrastructure & Cost Estimates

| Service | Tier | Estimated Monthly Cost |
|---------|------|----------------------|
| Vercel | Pro ($20/seat) | $20-40 |
| Cloudflare Workers | Paid ($5/mo, 10M requests) | $5 |
| Vercel Blob | Included with Vercel Pro | $0 |
| Gemini API | Pay-per-use (LLM fallback) | $5-15 |

**Total estimated monthly cost: $30-60/month.**

### 9.1 Cost Monitoring

- **Metric:** Cost per job, calculated as total Vercel serverless compute divided by total jobs per billing period.
- **Threshold:** If average cost per job exceeds $0.10, evaluate moving assembly/validation to CF Workers.
- **Tracking:** Log job ID, start/end time, page count, and Worker invocation count per job.
- **Review cadence:** Monthly for first 3 months, quarterly thereafter.

Enterprise-scale jobs (2,000+ pages) will have higher per-job costs due to more Worker invocations and longer orchestration function runtime. Monitor these separately to understand the cost profile of enterprise vs. standard jobs.

---

## 10. Development Phases

Calendar estimates assume 50-60% dedicated availability alongside client deliverable workload.

### Phase 1: Foundation (Weeks 1-4 | ~8 Calendar Weeks)

Deliverable: Sitemap parser with URL filtering, URL classifier, async job orchestration with chunked storage, basic UI.

- Project scaffolding: Next.js, CF Worker, shared TypeScript monorepo
- Sitemap parser with index support, URL exclusion filtering, and error handling
- URL classification engine (regex pass with confidence scoring)
- Async job orchestration: POST /api/jobs, GET /api/jobs/{id}/status, chunked Blob storage
- HMAC callback authentication for CF Worker
- Basic UI: input with exclusion editor, filtering summary, progress view, classified URL tree
- Data contract interfaces
- Unit test fixtures for classification engine

### Phase 2: Extraction & Assembly (Weeks 5-8 | ~16 Calendar Weeks)

Deliverable: MVP for home services sites with enterprise-scale extraction support.

- CF Worker extraction with HTMLRewriter, 50-URL chunking, configurable concurrency
- Fire-and-callback pattern with HMAC authentication
- Existing schema detection and parsing
- Extraction confidence scoring
- Schema generators for home services vertical
- Parent-wins rule
- JSON-LD output with confidence-based field omission
- Golden-file snapshot tests against 3-5 client sites (mix of standard and enterprise scale)

### Phase 3: Validation & UI (Weeks 9-11 | ~22 Calendar Weeks)

Deliverable: Full review UI with pagination, grouped summary, editing, and export. Legal vertical.

- Validation engine with JSON rule configuration
- Review UI: grouped summary view, pagination (50/page), lazy-loading from Blob chunks
- Filtering, search, and summary bar
- Field-level editing with raw JSON toggle
- Existing vs. generated comparison view
- Page type reclassification with instant regeneration
- Selective re-processing for failed/low-confidence pages
- Bulk ZIP export with manifest CSV and filtered export
- Legal vertical rule module
- Slack feedback webhook and completion notification
- Validation rule tests

### Phase 4: Intelligence & Polish (Weeks 12-14 | ~28 Calendar Weeks)

Deliverable: Production-ready with LLM fallback, SPA handling, enterprise load testing.

- LLM fallback for classification with retry/backoff
- LLM prompt design and calibration (separate deliverable)
- Vertical auto-detection
- SPA/browser rendering fallback
- Performance optimization and load testing at enterprise scale (2,000+ page sites)
- Full pipeline integration tests
- Team onboarding documentation and walkthroughs

**MVP Milestone:** Phase 1-2 (~16 calendar weeks) produces a usable MVP for home services sites at both standard and enterprise scale. Validate with 2-3 strategists on real client sites including at least one enterprise account before investing in Phase 3-4.

### 10.5 Testing Strategy

Forge's value depends on correctness. The testing strategy is layered to catch errors at each level.

**Unit Tests: Classification Engine** — 100+ URL pattern fixtures covering both verticals, edge cases (flat slugs, multi-level paths), and known-tricky URLs from real client sites. Each fixture specifies expected page type and minimum confidence. Tests run on every commit. Developed in Phase 1.

**Golden-File Snapshot Tests** — 3-5 real Scorpion client sites as reference sites, including at least one enterprise-scale account (500+ actionable pages). Full pipeline output captured as golden files. Subsequent runs diff against golden files to catch regressions. Developed in Phase 2.

**Validation Rule Tests** — Each validation rule has known-good and known-bad test cases. Developed in Phase 3.

**Integration Tests** — End-to-end tests with cached/mocked HTTP responses exercising the full async pipeline including chunked extraction, assembly, and validation. Enterprise-scale test case included (2,000+ mocked pages). Developed in Phase 4.

**Manual Validation Protocol** — During MVP testing, pilot strategists spot-check 5 random pages per job against the live site and report via Slack feedback. Target: 95%+ accuracy for fields with confidence above 0.7.

---

## 11. Known Limitations (v1)

| Limitation | Impact | Mitigation in v1 | Resolution |
|-----------|--------|------------------|------------|
| Three-level URL hierarchies | Parent-wins may misclassify on franchise sites | Manual reclassification in review UI | v1.1 |
| Flat-slug URLs | Regex cannot classify without directory cues | LLM fallback with lower confidence | Ongoing |
| Bot detection / CAPTCHA | Extraction fails on aggressive bot management | Marked as Blocked; allowlist recommendation | v2 |
| SPA / client-rendered | HTMLRewriter returns empty content | Auto-detection; browser rendering toggle | v1.1 |
| Multi-service combo pages | Don't fit single type cleanly | Classified as dominant type; manual edit | v1.1 |
| FAQPage schema | FAQ sections not detected in v1 | Skipped entirely | v2 |
| No automated deployment | Schema must be manually deployed | Copy buttons and bulk export | v2/v3 |
| Sites >10,000 actionable pages | Job duration may exceed practical limits | Exclusion filtering reduces working set; completion notifications | v2: queue system |

---

## 12. Future Considerations (Post-v1)

- **Additional verticals:** Medical, dental, home improvement, financial services
- **Additional schema types:** FAQPage, Review/AggregateRating, HowTo, VideoObject
- **GTM tag generation:** Schema as GTM Custom HTML tags
- **Direct CMS injection:** API integration with Scorpion CMS
- **Schema monitoring:** Periodic re-crawl for drift detection
- **Batch processing:** Queue multiple client sites in one session
