import Link from "next/link";
import {
  Globe,
  Brain,
  Code2,
  FileDown,
  CheckCircle2,
  Zap,
  ArrowRight,
  Search,
  SlidersHorizontal,
  FileCheck,
  Layers,
  GitCompare,
  Download,
  Shield,
  Cpu,
  BarChart3,
} from "lucide-react";

export default function FeaturesPage() {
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
            className="text-sm text-white transition-colors hidden sm:block"
          >
            Features
          </Link>
          <Link
            href="/how-it-works"
            className="text-sm text-[#888] hover:text-white transition-colors hidden sm:block"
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
        <div className="absolute top-[-15%] left-1/2 -translate-x-1/2 w-[800px] h-[500px] rounded-full bg-[#7c5cfc]/[0.1] blur-[120px] pointer-events-none animate-float-slow" />
        <div className="absolute top-[5%] right-[15%] w-[400px] h-[300px] rounded-full bg-[#2d8cf0]/[0.06] blur-[100px] pointer-events-none animate-float-slow-reverse" />

        <div className="relative z-10 max-w-3xl mx-auto text-center">
          <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-[-0.04em] text-white leading-[1.1] animate-fade-in-up">
            Built for{" "}
            <span className="text-brand-gradient">SEO at scale</span>
          </h1>
          <p className="mt-6 text-lg text-[#888] max-w-xl mx-auto leading-relaxed animate-fade-in-up-delay-1">
            Every feature designed to handle thousands of pages with zero manual
            work. From discovery to deployment-ready JSON-LD.
          </p>
        </div>
      </section>

      <div className="divider-gradient" />

      {/* ── Discovery ──────────────────────────────────────── */}
      <section className="relative py-20 px-6 overflow-hidden">
        <div className="absolute top-1/2 left-[10%] -translate-y-1/2 w-[500px] h-[400px] rounded-full bg-[#2d8cf0]/[0.04] blur-[100px] pointer-events-none" />
        <div className="relative max-w-5xl mx-auto">
          <div className="grid md:grid-cols-2 gap-16 items-center">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#2d8cf0]/10 px-3 py-1 text-xs text-[#4da2ff] font-medium">
                <Globe className="h-3.5 w-3.5" />
                Discovery
              </div>
              <h2 className="font-heading text-3xl font-semibold tracking-[-0.03em] text-white">
                Automatic sitemap crawling
              </h2>
              <p className="text-[#888] leading-relaxed">
                Point Forge at any domain. It finds and parses the sitemap,
                recursively follows sitemap indexes, and builds a complete URL
                inventory — filtering out utility pages, pagination, and noise
                using configurable exclusion patterns.
              </p>
              <ul className="space-y-3">
                {[
                  { icon: Search, text: "Recursive sitemap index traversal" },
                  {
                    icon: SlidersHorizontal,
                    text: "Configurable URL exclusion patterns",
                  },
                  {
                    icon: BarChart3,
                    text: "97.7% classification accuracy on flat-slug sites",
                  },
                ].map((item) => (
                  <li
                    key={item.text}
                    className="flex items-center gap-3 text-sm text-[#b4b4b4]"
                  >
                    <item.icon className="h-4 w-4 text-[#2d8cf0] shrink-0" />
                    {item.text}
                  </li>
                ))}
              </ul>
            </div>

            <div className="card-glow rounded-xl p-6 space-y-4">
              <h3 className="text-sm font-medium text-[#888]">
                Page Classification
              </h3>
              <div className="space-y-2">
                {pageTypes.map((pt) => (
                  <div
                    key={pt.type}
                    className="flex items-center justify-between rounded-lg bg-white/[0.02] border border-white/[0.04] px-4 py-2.5"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="h-2 w-2 rounded-full"
                        style={{ background: pt.color }}
                      />
                      <span className="text-sm text-[#b4b4b4]">
                        {pt.type}
                      </span>
                    </div>
                    <span className="text-xs text-[#555] font-mono">
                      {pt.example}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="divider-gradient" />

      {/* ── Extraction ─────────────────────────────────────── */}
      <section className="relative py-20 px-6 overflow-hidden">
        <div className="absolute top-1/2 right-[10%] -translate-y-1/2 w-[500px] h-[400px] rounded-full bg-[#7c5cfc]/[0.04] blur-[100px] pointer-events-none" />
        <div className="relative max-w-5xl mx-auto">
          <div className="grid md:grid-cols-2 gap-16 items-center">
            <div className="order-2 md:order-1 card-glow rounded-xl p-6">
              <h3 className="text-sm font-medium text-[#888] mb-4">
                Extracted Data
              </h3>
              <div className="space-y-3 text-sm font-mono">
                {extractedFields.map((field) => (
                  <div key={field.key} className="flex gap-3">
                    <span className="text-[#7c5cfc] shrink-0 w-28">
                      {field.key}
                    </span>
                    <span className="text-[#30a46c]">{field.value}</span>
                    <span className="ml-auto text-xs text-[#333]">
                      {field.confidence}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="order-1 md:order-2 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#7c5cfc]/10 px-3 py-1 text-xs text-[#a78bfa] font-medium">
                <Brain className="h-3.5 w-3.5" />
                Extraction
              </div>
              <h2 className="font-heading text-3xl font-semibold tracking-[-0.03em] text-white">
                Intelligent data extraction
              </h2>
              <p className="text-[#888] leading-relaxed">
                A Cloudflare Worker scrapes each page using HTMLRewriter for
                streaming extraction. It pulls business name, address, phone,
                opening hours, service areas, and more — with confidence scores
                on every field.
              </p>
              <ul className="space-y-3">
                {[
                  { icon: Cpu, text: "Edge-powered HTMLRewriter extraction" },
                  {
                    icon: Brain,
                    text: "Gemini LLM fallback for ambiguous pages",
                  },
                  {
                    icon: Shield,
                    text: "Confidence scoring on every extracted field",
                  },
                ].map((item) => (
                  <li
                    key={item.text}
                    className="flex items-center gap-3 text-sm text-[#b4b4b4]"
                  >
                    <item.icon className="h-4 w-4 text-[#7c5cfc] shrink-0" />
                    {item.text}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <div className="divider-gradient" />

      {/* ── Assembly & Validation ──────────────────────────── */}
      <section className="relative py-20 px-6 overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] rounded-full bg-[#30a46c]/[0.04] blur-[100px] pointer-events-none" />
        <div className="relative max-w-5xl mx-auto">
          <div className="grid md:grid-cols-2 gap-16 items-center">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#30a46c]/10 px-3 py-1 text-xs text-[#4ade80] font-medium">
                <Code2 className="h-3.5 w-3.5" />
                Assembly & Validation
              </div>
              <h2 className="font-heading text-3xl font-semibold tracking-[-0.03em] text-white">
                Schema.org compliant output
              </h2>
              <p className="text-[#888] leading-relaxed">
                Forge maps extracted data to the correct schema.org types —
                LocalBusiness subtypes for home services, LegalService and
                Person for legal. Every generated schema is validated against
                schema.org rules with clear error and warning messages.
              </p>
              <ul className="space-y-3">
                {[
                  { icon: Layers, text: "Proper @type mapping per vertical" },
                  {
                    icon: FileCheck,
                    text: "Full validation with error + warning + info severity",
                  },
                  {
                    icon: Code2,
                    text: "Nested PostalAddress, BreadcrumbList, areaServed",
                  },
                ].map((item) => (
                  <li
                    key={item.text}
                    className="flex items-center gap-3 text-sm text-[#b4b4b4]"
                  >
                    <item.icon className="h-4 w-4 text-[#30a46c] shrink-0" />
                    {item.text}
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-4">
              {schemaTypes.map((st) => (
                <div key={st.type} className="card-glow rounded-xl p-5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-white">
                      {st.type}
                    </span>
                    <span className="text-xs text-[#30a46c]">
                      {st.vertical}
                    </span>
                  </div>
                  <p className="text-xs text-[#555]">{st.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="divider-gradient" />

      {/* ── Review & Export ─────────────────────────────────── */}
      <section className="relative py-20 px-6 overflow-hidden">
        <div className="absolute top-1/2 right-[15%] -translate-y-1/2 w-[500px] h-[400px] rounded-full bg-[#f5a623]/[0.03] blur-[100px] pointer-events-none" />
        <div className="relative max-w-5xl mx-auto">
          <div className="grid md:grid-cols-2 gap-16 items-center">
            <div className="order-2 md:order-1">
              <div className="grid grid-cols-2 gap-3">
                {reviewFeatures.map((rf) => (
                  <div
                    key={rf.title}
                    className="card-glow rounded-xl p-5 space-y-2"
                  >
                    <rf.icon className="h-5 w-5 text-[#f5a623]" />
                    <h4 className="text-sm font-medium text-white">
                      {rf.title}
                    </h4>
                    <p className="text-xs text-[#555] leading-relaxed">
                      {rf.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="order-1 md:order-2 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#f5a623]/10 px-3 py-1 text-xs text-[#f5a623] font-medium">
                <FileDown className="h-3.5 w-3.5" />
                Review & Export
              </div>
              <h2 className="font-heading text-3xl font-semibold tracking-[-0.03em] text-white">
                Full control before deployment
              </h2>
              <p className="text-[#888] leading-relaxed">
                Every schema is reviewable before export. Edit individual fields
                in form mode or drop into raw JSON. Compare Forge&apos;s output
                against existing markup. Export one page or thousands as a ZIP.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA ────────────────────────────────────────────── */}
      <div className="divider-gradient" />
      <section className="py-20 px-6 text-center">
        <h2 className="font-heading text-3xl font-semibold tracking-[-0.03em] text-white">
          Ready to generate schema?
        </h2>
        <p className="mt-4 text-[#888] max-w-md mx-auto">
          Paste a domain and get deployment-ready JSON-LD in minutes.
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex items-center gap-2 rounded-full bg-white text-[#050510] px-6 py-3 text-sm font-semibold hover:bg-white/90 transition-colors"
        >
          Get Started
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

const pageTypes = [
  { type: "Homepage", color: "#94a3b8", example: "/" },
  { type: "Service Area", color: "#2d8cf0", example: "/plumbing-dallas/" },
  { type: "Service Line", color: "#30a46c", example: "/drain-cleaning/" },
  { type: "Location Page", color: "#f5a623", example: "/areas/frisco-tx/" },
  { type: "Attorney Profile", color: "#7c5cfc", example: "/attorneys/jane-doe/" },
  { type: "Utility", color: "#555", example: "/privacy-policy/" },
];

const extractedFields = [
  { key: "name", value: '"Acme Plumbing"', confidence: "98%" },
  { key: "telephone", value: '"(555) 123-4567"', confidence: "95%" },
  { key: "address", value: '"123 Main St, Dallas"', confidence: "92%" },
  { key: "openingHours", value: '"Mo-Fr 08:00-18:00"', confidence: "78%" },
  { key: "areaServed", value: '"Dallas, TX"', confidence: "85%" },
];

const schemaTypes = [
  {
    type: "Plumber / HVACBusiness / Electrician",
    vertical: "Home Services",
    description:
      "LocalBusiness subtypes with address, phone, hours, areaServed, and service details.",
  },
  {
    type: "LegalService / Person",
    vertical: "Legal",
    description:
      "Attorney profiles with jobTitle, worksFor, and practice area service schemas.",
  },
  {
    type: "BreadcrumbList",
    vertical: "All verticals",
    description:
      "Automatically generated from URL path structure for every page.",
  },
];

const reviewFeatures = [
  {
    icon: SlidersHorizontal,
    title: "Inline Editor",
    description: "Edit any field in form mode with live validation feedback.",
  },
  {
    icon: GitCompare,
    title: "Side-by-Side Diff",
    description:
      "Compare generated schema against existing markup on the page.",
  },
  {
    icon: Download,
    title: "Bulk ZIP Export",
    description: "Export all valid schemas as deployment-ready files.",
  },
  {
    icon: CheckCircle2,
    title: "Validation Status",
    description:
      "Every schema validated with clear error, warning, and info messages.",
  },
];
