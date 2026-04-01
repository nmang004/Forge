"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus, Clock, Info, Hammer } from "lucide-react";
import { cn } from "@/lib/utils";

interface RecentJob {
  id: string;
  domain: string;
  createdAt: string;
}

export function AppSidebar({ className }: { className?: string }) {
  const pathname = usePathname();
  const [recentJobs, setRecentJobs] = useState<RecentJob[]>([]);

  useEffect(() => {
    try {
      const stored = JSON.parse(
        localStorage.getItem("forge-recent-jobs") || "[]"
      );
      setRecentJobs(stored);
    } catch {
      /* localStorage may be unavailable */
    }
  }, []);

  return (
    <aside
      className={cn(
        "flex flex-col w-64 bg-sidebar text-sidebar-foreground border-r border-sidebar-border",
        className
      )}
    >
      {/* Brand */}
      <div className="h-14 flex items-center px-4 border-b border-sidebar-border shrink-0">
        <Link href="/" className="flex items-center gap-2">
          <Hammer className="h-5 w-5 text-primary" />
          <span className="font-heading font-bold text-lg text-white">
            Forge
          </span>
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {/* New Job */}
        <div>
          <Link
            href="/"
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground hover:bg-sidebar-accent transition-colors"
          >
            <Plus className="h-4 w-4 text-primary" />
            New Job
          </Link>
        </div>

        {/* Recent Jobs */}
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
            <Clock className="h-3 w-3" />
            Recent Jobs
          </div>
          {recentJobs.length === 0 ? (
            <p className="px-3 text-xs text-muted-foreground">
              No recent jobs
            </p>
          ) : (
            recentJobs.map((job) => {
              const isActive = pathname === `/jobs/${job.id}`;
              return (
                <Link
                  key={job.id}
                  href={`/jobs/${job.id}`}
                  className={cn(
                    "flex flex-col rounded-lg px-3 py-2 text-sm transition-colors",
                    isActive
                      ? "bg-sidebar-accent text-white"
                      : "text-sidebar-foreground hover:bg-sidebar-accent/50"
                  )}
                >
                  <span className="truncate font-medium">{job.domain}</span>
                  <span className="text-xs text-muted-foreground truncate">
                    {job.id.slice(0, 8)}...
                  </span>
                </Link>
              );
            })
          )}
        </div>
      </nav>

      {/* Footer */}
      <div className="border-t border-sidebar-border px-3 py-3">
        <Link
          href="/"
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:text-sidebar-foreground transition-colors"
        >
          <Info className="h-4 w-4" />
          About
        </Link>
      </div>
    </aside>
  );
}
