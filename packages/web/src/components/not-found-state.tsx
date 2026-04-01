"use client";

/** 404 state with brand styling and icon. */

import { Search, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export function NotFoundState() {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-6 animate-fade-in-up">
      <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center">
        <Search className="h-8 w-8 text-muted-foreground" />
      </div>
      <div className="text-center space-y-2">
        <h2 className="font-heading text-xl font-semibold">Job Not Found</h2>
        <p className="text-muted-foreground text-sm">
          This job may have expired or the ID is invalid.
        </p>
      </div>
      <Link href="/">
        <Button variant="outline">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Start a New Job
        </Button>
      </Link>
    </div>
  );
}
