"use client";

/** Validation status badge showing valid/warning/error with icon. */

import { Badge } from "@/components/ui/badge";
import { CheckCircle2, AlertTriangle, XCircle, MinusCircle } from "lucide-react";

interface ValidationBadgeProps {
  status: "valid" | "warning" | "error" | "skipped";
}

const config = {
  valid: { icon: CheckCircle2, label: "Valid", className: "text-green-600 border-green-300 bg-green-50" },
  warning: { icon: AlertTriangle, label: "Warning", className: "text-amber-600 border-amber-300 bg-amber-50" },
  error: { icon: XCircle, label: "Error", className: "text-red-600 border-red-300 bg-red-50" },
  skipped: { icon: MinusCircle, label: "Skipped", className: "text-gray-500 border-gray-300 bg-gray-50" },
};

export function ValidationBadge({ status }: ValidationBadgeProps) {
  const { icon: Icon, label, className } = config[status];

  return (
    <Badge variant="outline" className={`text-xs gap-1 ${className}`}>
      <Icon className="h-3 w-3" />
      {label}
    </Badge>
  );
}
