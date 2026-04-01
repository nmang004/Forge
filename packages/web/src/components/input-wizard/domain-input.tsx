"use client";

/** Domain or sitemap URL input field with basic validation. */

import { Input } from "@/components/ui/input";

interface DomainInputProps {
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
}

export function DomainInput({ value, onChange, error, disabled }: DomainInputProps) {
  return (
    <div className="space-y-1">
      <Input
        type="text"
        placeholder="Enter domain or sitemap URL"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className={`text-base h-12 ${error ? "border-destructive" : ""}`}
        autoFocus
      />
      {error && (
        <p className="text-sm text-destructive">{error}</p>
      )}
    </div>
  );
}
