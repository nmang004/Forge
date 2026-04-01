import Link from "next/link";
import { Zap } from "lucide-react";

export default function JobsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-[#050510]">
      {/* Header */}
      <header className="sticky top-0 z-40 h-14 flex items-center justify-between px-6 border-b border-white/[0.06] bg-[#050510]/80 backdrop-blur-md shrink-0">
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
            href="/"
            className="text-sm font-medium text-white bg-white/[0.08] hover:bg-white/[0.12] border border-white/[0.06] rounded-full px-4 py-1.5 transition-colors"
          >
            New Job
          </Link>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
