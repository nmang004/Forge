import Link from "next/link";
import {
  Zap,
  ArrowRight,
  Globe,
  Brain,
  Code2,
  FileDown,
  CheckCircle2,
} from "lucide-react";

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#050510] noise-overlay">
      {/* ── Navigation ─────────────────────────────────────── */}
      <nav className="sticky top-0 z-40 h-14 flex items-center justify-between px-6 border-b border-white/[0.06] bg-[#050510]/80 backdrop-blur-md">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="h-7 w-7 rounded-lg bg-brand-gradient flex items-center justify-center">
            <Zap className="h-4 w-4 text-white" />
          </div>
          <span className="font-heading font-semibold text-lg text-white tracking-tight">
            Forge
          </span>
        </Link>
        <div className="flex items-center gap-6">
          <Link
            href="/features"
            className="text-sm text-[#888] hover:text-white transition-colors hidden sm:block"
          >
            Features
          </Link>
          <Link
            href="/how-it-works"
            className="text-sm text-white transition-colors hidden sm:block"
          >
            How It Works
          </Link>
          <Link
            href="/"
            className="text-sm font-medium text-white bg-white/[0.08] hover:bg-white/[0.12] border border-white/[0.06] rounded-full px-4 py-1.5 transition-colors"
          >
            Get Started
          </Link>
        </div>
      </nav>

      {/* ── Hero ───────────────────────────────────────────── */}
      <section className="relative pt-24 sm:pt-32 pb-16 px-6 overflow-hidden">
        <div className="absolute top-[-15%] left-1/2 -translate-x-1/2 w-[800px] h-[500px] rounded-full bg-[#2d8cf0]/[0.1] blur-[120px] pointer-events-none animate-float-slow" />
        <div className="absolute top-[5%] left-[15%] w-[400px] h-[300px] rounded-full bg-[#7c5cfc]/[0.06] blur-[100px] pointer-events-none animate-float-slow-reverse" />

        <div className="relative z-10 max-w-3xl mx-auto text-center">
          <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-[-0.04em] text-white leading-[1.1] animate-fade-in-up">
            Domain in,{" "}
            <span className="text-brand-gradient">schema out</span>
          </h1>
          <p className="mt-6 text-lg text-[#888] max-w-xl mx-auto leading-relaxed animate-fade-in-up-delay-1">
            Forge handles the entire pipeline — discovery, classification,
            extraction, assembly, and validation — so you don&apos;t have to.
          </p>
        </div>
      </section>

      <div className="divider-gradient" />

      {/* ── Steps ──────────────────────────────────────────── */}
      <section className="relative py-20 px-6 overflow-hidden">
        <div className="absolute top-[20%] left-[5%] w-[500px] h-[500px] rounded-full bg-[#2d8cf0]/[0.04] blur-[120px] pointer-events-none animate-float-slow" />
        <div className="absolute top-[60%] right-[5%] w-[500px] h-[500px] rounded-full bg-[#7c5cfc]/[0.04] blur-[120px] pointer-events-none animate-float-slow-reverse" />
        <div className="relative max-w-4xl mx-auto space-y-0">
          {pipelineSteps.map((step, i) => (
            <div key={step.title} className="relative">
              {/* Vertical connector line */}
              {i < pipelineSteps.length - 1 && (
                <div className="hidden md:block absolute left-6 top-16 bottom-0 w-px bg-gradient-to-b from-white/[0.08] to-transparent" />
              )}

              <div className="flex gap-8 items-start pb-16">
                {/* Step number */}
                <div className="shrink-0 relative">
                  <div
                    className="h-12 w-12 rounded-full flex items-center justify-center text-sm font-heading font-semibold text-white shadow-lg"
                    style={{
                      background: `linear-gradient(135deg, ${step.color}, ${step.colorEnd})`,
                      boxShadow: `0 0 24px ${step.color}33`,
                    }}
                  >
                    {i + 1}
                  </div>
                </div>

                {/* Content */}
                <div className="flex-1 space-y-4 pt-1">
                  <div>
                    <div className="text-xs text-[#555] uppercase tracking-wider font-medium mb-1">
                      {step.phase}
                    </div>
                    <h2 className="font-heading text-2xl font-semibold text-white">
                      {step.title}
                    </h2>
                  </div>
                  <p className="text-[#888] leading-relaxed max-w-xl">
                    {step.description}
                  </p>

                  {/* Details */}
                  <div className="grid sm:grid-cols-2 gap-3 pt-2">
                    {step.details.map((detail) => (
                      <div
                        key={detail}
                        className="flex items-start gap-2 text-sm text-[#b4b4b4]"
                      >
                        <CheckCircle2
                          className="h-4 w-4 shrink-0 mt-0.5"
                          style={{ color: step.color }}
                        />
                        {detail}
                      </div>
                    ))}
                  </div>

                  {/* Output preview */}
                  {step.output && (
                    <div className="card-glow rounded-lg p-4 mt-4">
                      <div className="text-xs text-[#555] mb-2">
                        {step.outputLabel}
                      </div>
                      <pre className="text-xs font-mono text-[#888] whitespace-pre-wrap">
                        {step.output}
                      </pre>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── CTA ────────────────────────────────────────────── */}
      <div className="divider-gradient" />
      <section className="py-20 px-6 text-center">
        <h2 className="font-heading text-3xl font-semibold tracking-[-0.03em] text-white">
          See it in action
        </h2>
        <p className="mt-4 text-[#888] max-w-md mx-auto">
          Paste a domain and watch Forge process it in real time.
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex items-center gap-2 rounded-full bg-white text-[#050510] px-6 py-3 text-sm font-semibold hover:bg-white/90 transition-colors"
        >
          Try Forge now
          <ArrowRight className="h-4 w-4" />
        </Link>
      </section>

      {/* ── Footer ─────────────────────────────────────────── */}
      <div className="divider-gradient" />
      <footer className="py-8 px-6">
        <div className="max-w-5xl mx-auto flex items-center justify-between text-sm text-[#555]">
          <span>
            Built by <span className="text-[#888]">Nick Mangubat</span>
          </span>
          <Link
            href="/"
            className="flex items-center gap-2 text-[#888] hover:text-white transition-colors"
          >
            <div className="h-5 w-5 rounded bg-brand-gradient flex items-center justify-center">
              <Zap className="h-3 w-3 text-white" />
            </div>
            Forge
          </Link>
        </div>
      </footer>
    </div>
  );
}

const pipelineSteps = [
  {
    phase: "Phase 1",
    title: "Discover every page",
    description:
      "Enter a domain or sitemap URL. Forge fetches the sitemap (including nested sitemap indexes), parses every URL, and filters out utility pages using configurable exclusion patterns. What remains is your actionable URL inventory.",
    color: "#2d8cf0",
    colorEnd: "#4da2ff",
    details: [
      "Recursive sitemap index traversal",
      "Default exclusion patterns for /blog/, /careers/, /tag/",
      "Custom pattern support via the advanced options panel",
      "Handles 50 to 5,000+ page sitemaps",
    ],
    outputLabel: "Discovery output",
    output: `Found 847 URLs in sitemap\nExcluded 312 (blog: 189, careers: 43, tag: 80)\n→ 535 actionable URLs`,
  },
  {
    phase: "Phase 2",
    title: "Classify every URL",
    description:
      "Each URL is classified by page type using a three-tier system: regex pattern matching first, then keyword + geo analysis, then Gemini LLM fallback for ambiguous pages. Each classification includes a confidence score.",
    color: "#7c5cfc",
    colorEnd: "#a78bfa",
    details: [
      "Regex matching for common URL patterns",
      "Keyword + geographic analysis for city/state pages",
      "Gemini LLM fallback for ambiguous URLs",
      "Confidence scores from 0-100% on every classification",
    ],
    outputLabel: "Classification result",
    output: `/plumbing-dallas/     → service_area_parent  (regex, 95%)\n/drain-cleaning/      → service_line         (keyword, 88%)\n/about-our-team/      → utility              (llm, 72%)`,
  },
  {
    phase: "Phase 3",
    title: "Extract business data",
    description:
      "A Cloudflare Worker visits each page and uses HTMLRewriter for streaming extraction. It pulls structured data from HTML — business name, address, phone, hours, services, team members — with confidence scores on every field.",
    color: "#30a46c",
    colorEnd: "#4ade80",
    details: [
      "Edge-deployed Cloudflare Worker extraction",
      "HTMLRewriter for streaming HTML parsing",
      "Chunked processing (10 URLs per batch)",
      "Automatic retry on transient failures",
    ],
    output: null,
    outputLabel: "",
  },
  {
    phase: "Phase 4",
    title: "Assemble valid JSON-LD",
    description:
      "Extracted data maps to the correct schema.org types based on page classification and vertical. Forge handles nested objects (PostalAddress, areaServed), generates BreadcrumbList from URL paths, and validates every schema against schema.org rules.",
    color: "#f5a623",
    colorEnd: "#fbbf24",
    details: [
      "Vertical-aware @type mapping (Plumber, LegalService, etc.)",
      "Nested PostalAddress, GeoCoordinates, areaServed",
      "Auto-generated BreadcrumbList from URL structure",
      "Full validation: errors, warnings, and info messages",
    ],
    output: null,
    outputLabel: "",
  },
  {
    phase: "Phase 5",
    title: "Review and export",
    description:
      "Browse results page by page in the review UI. Filter by page type, validation status, or search. Edit fields inline or switch to raw JSON mode. Compare generated schema against existing markup. Export one page or everything as a ZIP.",
    color: "#e5484d",
    colorEnd: "#f87171",
    details: [
      "Inline field editor with live validation",
      "Raw JSON editor with syntax validation",
      "Side-by-side diff against existing schema",
      "Bulk ZIP export with active filter support",
    ],
    output: null,
    outputLabel: "",
  },
];
