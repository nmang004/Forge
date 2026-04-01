<p align="center">
  <img src="docs/hero.jpg" alt="Schema markup at scale — Forge generates JSON-LD for home services and legal websites" width="800" />
  <h1 align="center">Forge</h1>
  <p align="center">
    <strong>Schema markup for a 1,000-page site takes 40+ hours manually.<br/>Forge does it in 4 minutes.</strong>
  </p>
  <p align="center">
    <a href="docs/architecture-spec-v1.3.md">Architecture Spec</a>
    &middot;
    <a href="docs/technical-design.md">Technical Design</a>
  </p>
  <p align="center">
    <img src="https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/tests-412%20passing-23BF57" alt="Tests" />
    <img src="https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs" alt="Next.js 16" />
    <img src="https://img.shields.io/badge/Cloudflare%20Workers-HTMLRewriter-F38020?logo=cloudflare&logoColor=white" alt="CF Workers" />
    <img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT License" />
  </p>
</p>

---

Forge is an automated JSON-LD generation engine that takes a domain URL and produces validated, deployment-ready structured data for every page on the site. It parses sitemaps, classifies page types with 97.7% accuracy, extracts business data from the DOM, assembles schema per Google's guidelines, and outputs everything in a reviewable, exportable format.

Supports home services and legal verticals.

## Before & After

<table>
<tr>
<th width="50%">Without Forge</th>
<th width="50%">With Forge</th>
</tr>
<tr>
<td>

- Open each page manually
- Inspect source for existing schema
- Write JSON-LD by hand for each page type
- Look up correct `@type` subtypes
- Validate each block in Google's testing tool
- Repeat 200-1,000+ times
- **~40 hours per site**

</td>
<td>

- Paste one domain URL
- Review generated schema with confidence scores
- Edit fields inline or switch to raw JSON
- Compare against existing schema side-by-side
- Export all as ZIP with manifest
- **~4 minutes per site**

</td>
</tr>
</table>

## Key Features

- **Full-site discovery** — Parses sitemaps (including nested indexes), applies 24+ exclusion patterns, handles 50-5,000+ page sites
- **Intelligent classification** — Four-stage classifier: regex patterns, keyword matching (200+ terms), geo detection (800+ US cities), Gemini LLM fallback. 97.7% accuracy on a 1,364-page site with zero LLM calls
- **Parallel DOM extraction** — Cloudflare Worker with HTMLRewriter extracts NAP data, services, attorney info, breadcrumbs, social links, meta tags, logos, geo coordinates, and detects existing JSON-LD
- **Vertical-aware assembly** — Rule engines per vertical generate the right schema types with automatic subtype detection (PestControlService, Plumber, Electrician, HVACBusiness, and 7 more)
- **`@graph` output with `@id` cross-linking** — All entities for a page are wrapped in a single `@graph` block at export time, with `@id` references connecting Organization, WebPage, WebSite, and content entities
- **Field-level validation** — 28 rules covering required fields, format checks (`+1-XXX-XXX-XXXX` phone, `@id` URL fragments), and Google Rich Results guidelines
- **Full review UI** — Expandable page tree with validation status, dual-mode editor (structured form + raw JSON), existing schema comparison with diff highlighting, one-click copy with `<script>` tags, bulk ZIP export with CSV manifest
- **New page types** — ContactPage, AboutPage, BlogPosting, VideoObject with dedicated extraction handlers and classification patterns

## Architecture

<p align="center">
  <img src="docs/architecture.svg" alt="Forge Architecture — engine, web, and worker packages" width="900" />
</p>

## Pipeline

<p align="center">
  <img src="docs/pipeline.svg" alt="Forge Pipeline — Discovery, Classification, Extraction, Assembly, Validation, Review" width="900" />
</p>

| Phase | What happens | Time |
|-------|-------------|------|
| **Discovery** | Parse sitemap XML, filter blogs/resources/non-actionable pages | ~2s |
| **Classification** | Assign page type + confidence (regex, keywords, geo, LLM) | ~3s |
| **Extraction** | CF Worker fetches pages in chunks, HTMLRewriter extracts fields | 1-4 min |
| **Assembly** | Generate JSON-LD per vertical rules, detect business subtypes | ~2s |
| **Validation** | Structural checks, confidence scoring, Rich Results rule checks | ~1s |
| **Review** | Browse results, edit schema, compare diffs, copy/export | You |

The extraction phase uses a **synchronous relay architecture**: a single Vercel function drives extraction sequentially, calling the CF Worker per chunk and writing results to Blob. When approaching the 300s time limit, it saves progress and triggers a continuation. This avoids callback concurrency issues while handling sites of any size.

## Schema Types

| Page Type | Home Services | Legal |
|-----------|:---:|:---:|
| Homepage | Organization + LocalBusiness + WebPage + WebSite | Organization + LocalBusiness + WebPage + WebSite |
| Service Area | LocalBusiness + WebPage + BreadcrumbList | LocalBusiness + WebPage + BreadcrumbList |
| Service Area (Child) | WebPage + BreadcrumbList | WebPage + BreadcrumbList |
| Service Line | Service + WebPage + BreadcrumbList | — |
| Practice Area | — | LegalService + WebPage + BreadcrumbList |
| Attorney Profile | — | ProfilePage + Person + WebPage + BreadcrumbList |
| Location Page | LocalBusiness + WebPage + BreadcrumbList | LocalBusiness + WebPage + BreadcrumbList |
| Contact Page | ContactPage + WebPage | ContactPage + WebPage |
| About Page | AboutPage + WebPage | AboutPage + WebPage |
| Blog Post | BlogPosting + WebPage | BlogPosting + WebPage |
| Video Page | VideoObject + WebPage | VideoObject + WebPage |

LocalBusiness subtypes are auto-detected from homepage content: PestControlService, HVACBusiness, Plumber, Electrician, RoofingContractor, LandscapingBusiness, GeneralContractor, HousekeepingService, Locksmith, MovingCompany.

## Getting Started

### Prerequisites

- Node.js 20.9+
- npm 10+
- [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/) — Worker deployment
- A Cloudflare account (free tier works)
- A Vercel account (for Blob storage and deployment)

### Install

```bash
git clone https://github.com/nmang004/Forge.git
cd Forge
npm install
```

### Environment

```bash
cp .env.example packages/web/.env.local
# Fill in the values — see table below
```

| Variable | Description |
|----------|-------------|
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob storage token |
| `CF_WORKER_URL` | Worker endpoint (`https://your-worker.workers.dev`) |
| `GEMINI_API_KEY` | Google Gemini key (LLM classification fallback) |
| `HMAC_SECRET` | Shared secret for Worker authentication |
| `INTERNAL_SECRET` | Internal phase trigger authentication |
| `NEXT_PUBLIC_APP_URL` | App URL (`http://localhost:3000` for dev) |

### Development

```bash
npx turbo dev                            # All packages
npx turbo dev --filter=@forge/web        # Next.js on localhost:3000
npx turbo dev --filter=@forge/worker     # Wrangler on localhost:8787

npx turbo build                          # Production build
npx turbo test                           # 412 tests across 3 packages
npx turbo typecheck                      # Strict TypeScript checks
```

### Deployment

**Web** — Deploy to Vercel.

```bash
cd packages/web && vercel deploy --prod
```

**Worker** — Deploy to Cloudflare.

```bash
cd packages/worker && wrangler deploy
```

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/jobs` | Create a schema generation job |
| `GET` | `/api/jobs/{id}/status` | Poll job phase and progress |
| `GET` | `/api/jobs/{id}/classified` | Classification results |
| `GET` | `/api/jobs/{id}/assembly` | Assembly results (paginated, filterable) |
| `GET` | `/api/jobs/{id}/export` | Bulk ZIP export with manifest CSV |
| `POST` | `/api/jobs/{id}/reprocess` | Re-extract specific failed URLs |

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router, Server Components) |
| UI | shadcn/ui, Tailwind CSS 4, Lucide icons |
| Storage | Vercel Blob (private access, retry-wrapped) |
| Extraction | Cloudflare Workers + HTMLRewriter |
| LLM | Gemini 3.1 Flash Lite (classification fallback) |
| Monorepo | Turborepo (parallel builds, remote caching) |
| Testing | Vitest (412 tests) |
| Language | TypeScript (strict mode, zero `any`) |

## License

[MIT](LICENSE)
