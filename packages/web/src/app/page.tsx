import Link from "next/link";
import {
  Globe,
  Brain,
  Code2,
  FileDown,
  CheckCircle2,
  Zap,
  ArrowRight,
} from "lucide-react";
import { HeroInput } from "@/components/landing/hero-input";

export default function LandingPage() {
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
            className="text-sm text-[#888] hover:text-white transition-colors hidden sm:block"
          >
            How It Works
          </Link>
          <Link
            href="/features"
            className="text-sm font-medium text-white bg-white/[0.08] hover:bg-white/[0.12] border border-white/[0.06] rounded-full px-4 py-1.5 transition-colors"
          >
            Learn More
          </Link>
        </div>
      </nav>

      {/* ── Hero ───────────────────────────────────────────── */}
      <section className="relative pt-24 sm:pt-32 lg:pt-40 pb-16 px-6 overflow-hidden">
        {/* Animated floating gradient orbs */}
        <div className="absolute top-[-15%] left-1/2 -translate-x-1/2 w-[800px] h-[500px] rounded-full bg-[#2d8cf0]/[0.12] blur-[120px] pointer-events-none animate-float-slow" />
        <div className="absolute top-[5%] left-[15%] w-[500px] h-[400px] rounded-full bg-[#7c5cfc]/[0.08] blur-[100px] pointer-events-none animate-float-slow-reverse" />
        <div className="absolute top-[20%] right-[10%] w-[300px] h-[300px] rounded-full bg-[#2d8cf0]/[0.05] blur-[80px] pointer-events-none animate-float-slow" />

        <div className="relative z-10 max-w-3xl mx-auto text-center">
          {/* Headline */}
          <h1 className="font-heading text-5xl sm:text-6xl lg:text-7xl font-semibold tracking-[-0.04em] text-white leading-[1.05] animate-fade-in-up">
            Schema markup
            <br />
            <span className="text-brand-gradient">at scale</span>
          </h1>

          {/* Subheading */}
          <p className="mt-6 text-lg sm:text-xl text-[#888] max-w-xl mx-auto leading-relaxed animate-fade-in-up-delay-1">
            Automated JSON-LD for home services and legal websites.
            Sitemap in, deployment-ready schema out.
          </p>

          {/* Input */}
          <div className="mt-10 animate-fade-in-up-delay-2">
            <HeroInput />
          </div>
        </div>

        {/* ── Product Preview (code window) ────────────────── */}
        <div className="relative z-10 max-w-3xl mx-auto mt-14 animate-fade-in-up-delay-3">
          {/* Glow behind the code window */}
          <div className="absolute -inset-4 bg-gradient-to-b from-[#2d8cf0]/[0.08] to-[#7c5cfc]/[0.04] rounded-3xl blur-2xl pointer-events-none" />

          <div className="relative code-window group">
            {/* Highlight sweep animation */}
            <div className="code-window-highlight" />
            <div className="code-window-bar">
              <div className="code-window-dot bg-[#ff5f57]" />
              <div className="code-window-dot bg-[#febc2e]" />
              <div className="code-window-dot bg-[#28c840]" />
              <span className="ml-3 text-xs text-[#555]">
                Generated JSON-LD — LocalBusiness
              </span>
            </div>
            <div className="grid grid-cols-[auto_1fr] text-[13px] leading-[1.7] font-mono">
              {/* Line numbers */}
              <div className="select-none text-right pr-4 pl-4 py-4 text-[#333] border-r border-white/[0.04]">
                <div>1</div><div>2</div><div>3</div><div>4</div><div>5</div>
                <div>6</div><div>7</div><div>8</div><div>9</div><div>10</div>
                <div>11</div><div>12</div><div>13</div>
              </div>
              {/* Code */}
              <div className="overflow-x-auto">
                <pre className="px-4 py-4 text-[#888] whitespace-pre">{`<`}<span className="text-[#e5484d]">script</span>{` type=`}<span className="text-[#30a46c]">{`"application/ld+json"`}</span>{`>`}{"\n"}{`{`}{"\n"}{`  `}<span className="text-[#7c5cfc]">{`"@context"`}</span>{`: `}<span className="text-[#30a46c]">{`"https://schema.org"`}</span>{`,`}{"\n"}{`  `}<span className="text-[#7c5cfc]">{`"@type"`}</span>{`: `}<span className="text-[#30a46c]">{`"Plumber"`}</span>{`,`}{"\n"}{`  `}<span className="text-[#7c5cfc]">{`"name"`}</span>{`: `}<span className="text-[#30a46c]">{`"Acme Plumbing Services"`}</span>{`,`}{"\n"}{`  `}<span className="text-[#7c5cfc]">{`"telephone"`}</span>{`: `}<span className="text-[#30a46c]">{`"(555) 123-4567"`}</span>{`,`}{"\n"}{`  `}<span className="text-[#7c5cfc]">{`"url"`}</span>{`: `}<span className="text-[#30a46c]">{`"https://acmeplumbing.com"`}</span>{`,`}{"\n"}{`  `}<span className="text-[#7c5cfc]">{`"address"`}</span>{`: {`}{"\n"}{`    `}<span className="text-[#7c5cfc]">{`"@type"`}</span>{`: `}<span className="text-[#30a46c]">{`"PostalAddress"`}</span>{`,`}{"\n"}{`    `}<span className="text-[#7c5cfc]">{`"streetAddress"`}</span>{`: `}<span className="text-[#30a46c]">{`"123 Main St"`}</span>{"\n"}{`  }`}{"\n"}{`}`}{"\n"}{`</`}<span className="text-[#e5484d]">script</span>{`>`}</pre>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Gradient divider ───────────────────────────────── */}
      <div className="divider-gradient" />

      {/* ── Features — Bento Grid ──────────────────────────── */}
      <section id="features" className="relative py-24 px-6 overflow-hidden">
        {/* Background glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[500px] rounded-full bg-[#7c5cfc]/[0.04] blur-[120px] pointer-events-none" />
        <div className="relative max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="font-heading text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-white">
              Four stages to{" "}
              <span className="text-brand-gradient">valid schema</span>
            </h2>
            <p className="mt-4 text-[#888] max-w-lg mx-auto">
              From raw sitemap to deployment-ready JSON-LD — fully automated.
              No manual tagging. No spreadsheet mapping.
            </p>
          </div>

          {/* Bento grid: 2-col layout, first card spans full width */}
          <div className="grid md:grid-cols-2 gap-4">
            {/* Hero card — full width */}
            <div className="md:col-span-2 card-glow rounded-xl p-8">
              <div className="flex flex-col md:flex-row md:items-center gap-6">
                <div className="flex-1 space-y-3">
                  <div className="inline-flex items-center gap-2 rounded-full bg-[#2d8cf0]/10 px-3 py-1 text-xs text-[#4da2ff] font-medium">
                    <Globe className="h-3.5 w-3.5" />
                    Step 1
                  </div>
                  <h3 className="font-heading text-xl font-semibold text-white">
                    Automated Discovery
                  </h3>
                  <p className="text-[#888] text-sm leading-relaxed max-w-md">
                    Paste a domain. Forge crawls the sitemap, filters out
                    utility pages, and classifies every URL by type — homepage,
                    service page, location page, attorney profile, and more.
                  </p>
                </div>
                <div className="flex items-center gap-3 text-sm text-[#555]">
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-2xl font-heading font-semibold text-white">
                      97.7%
                    </span>
                    <span className="text-xs text-[#555]">Accuracy</span>
                  </div>
                  <div className="h-10 w-px bg-white/[0.06]" />
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-2xl font-heading font-semibold text-white">
                      5k+
                    </span>
                    <span className="text-xs text-[#555]">Pages/job</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Card 2 */}
            <div className="card-glow rounded-xl p-6 space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#7c5cfc]/10 px-3 py-1 text-xs text-[#a78bfa] font-medium">
                <Brain className="h-3.5 w-3.5" />
                Step 2
              </div>
              <h3 className="font-heading text-lg font-semibold text-white">
                Smart Extraction
              </h3>
              <p className="text-[#888] text-sm leading-relaxed">
                Pulls business name, address, phone, services, and more from raw
                HTML. Confidence scores flag uncertain data. LLM fallback
                handles edge cases.
              </p>
            </div>

            {/* Card 3 */}
            <div className="card-glow rounded-xl p-6 space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#30a46c]/10 px-3 py-1 text-xs text-[#4ade80] font-medium">
                <Code2 className="h-3.5 w-3.5" />
                Step 3
              </div>
              <h3 className="font-heading text-lg font-semibold text-white">
                Schema Assembly
              </h3>
              <p className="text-[#888] text-sm leading-relaxed">
                Generates valid JSON-LD with proper @type mapping, nested
                addresses, service areas, and BreadcrumbList. Every schema is
                validated against schema.org.
              </p>
            </div>

            {/* Card 4 — full width */}
            <div className="md:col-span-2 card-glow rounded-xl p-8">
              <div className="flex flex-col md:flex-row md:items-center gap-6">
                <div className="flex-1 space-y-3">
                  <div className="inline-flex items-center gap-2 rounded-full bg-[#f5a623]/10 px-3 py-1 text-xs text-[#f5a623] font-medium">
                    <FileDown className="h-3.5 w-3.5" />
                    Step 4
                  </div>
                  <h3 className="font-heading text-xl font-semibold text-white">
                    Review & Export
                  </h3>
                  <p className="text-[#888] text-sm leading-relaxed max-w-lg">
                    Browse results page by page. Edit fields inline or switch to
                    raw JSON. Compare generated schema against existing markup.
                    Export everything as a deployment-ready ZIP.
                  </p>
                </div>
                <div className="flex flex-col gap-2 text-sm">
                  {[
                    "Inline field editor",
                    "Side-by-side comparison",
                    "Bulk ZIP export",
                    "Per-page copy to clipboard",
                  ].map((item) => (
                    <div
                      key={item}
                      className="flex items-center gap-2 text-[#888]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#30a46c] shrink-0" />
                      {item}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* CTA to features page */}
          <div className="text-center mt-12">
            <Link
              href="/features"
              className="inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.08] px-5 py-2.5 text-sm font-medium text-white transition-colors"
            >
              Explore all features
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── Gradient divider ───────────────────────────────── */}
      <div className="divider-gradient" />

      <section
        id="how-it-works"
        className="py-24 px-6"
      >
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="font-heading text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-white">
              Three steps.{" "}
              <span className="text-brand-gradient">That&apos;s it.</span>
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-12">
            {steps.map((step, i) => (
              <div key={step.title}>
                <div className="text-center space-y-4">
                  <div className="inline-flex items-center justify-center h-10 w-10 rounded-full bg-brand-gradient text-sm font-heading font-semibold text-white shadow-lg shadow-[#2d8cf0]/20">
                    {i + 1}
                  </div>
                  <h3 className="font-heading font-semibold text-white">
                    {step.title}
                  </h3>
                  <p className="text-sm text-[#888] leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-16">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full bg-white text-[#050510] px-6 py-3 text-sm font-semibold hover:bg-white/90 transition-colors"
            >
              Try it now
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/how-it-works"
              className="inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.08] px-5 py-2.5 text-sm font-medium text-white transition-colors"
            >
              See the full pipeline
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ─────────────────────────────────────────── */}
      <div className="divider-gradient" />
      <footer className="py-8 px-6">
        <div className="max-w-5xl mx-auto flex items-center justify-between text-sm text-[#555]">
          <span>
            Built by{" "}
            <span className="text-[#888]">Nick Mangubat</span>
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

const steps = [
  {
    title: "Paste your domain",
    description:
      "Enter any domain or sitemap URL. Forge discovers every page and classifies it automatically.",
  },
  {
    title: "Review the output",
    description:
      "Browse results with validation status, confidence scores, and side-by-side schema comparison.",
  },
  {
    title: "Export and deploy",
    description:
      "Copy individual schemas or export everything as a ZIP ready for your CMS.",
  },
];
