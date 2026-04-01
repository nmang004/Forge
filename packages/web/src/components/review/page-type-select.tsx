"use client";

/**
 * Page type reclassification dropdown with confirmation dialog.
 * Options are filtered by vertical.
 */

import { useState } from "react";
import { PageType } from "@forge/engine";
import { pageTypeLabel } from "@/lib/page-type-colors";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface PageTypeSelectProps {
  currentType: PageType;
  vertical: string;
  onReclassify: (newType: PageType) => void;
}

// ---------------------------------------------------------------------------
// Options by vertical
// ---------------------------------------------------------------------------

const HOME_SERVICES_TYPES: PageType[] = [
  PageType.HOMEPAGE,
  PageType.SERVICE_AREA_PARENT,
  PageType.SERVICE_AREA_CHILD,
  PageType.SERVICE_LINE,
  PageType.LOCATION_PAGE,
  PageType.CONTACT_PAGE,
  PageType.ABOUT_PAGE,
  PageType.BLOG_POST,
  PageType.VIDEO_PAGE,
  PageType.UTILITY,
];

const LEGAL_TYPES: PageType[] = [
  PageType.HOMEPAGE,
  PageType.SERVICE_AREA_PARENT,
  PageType.SERVICE_AREA_CHILD,
  PageType.PRACTICE_AREA,
  PageType.ATTORNEY_PROFILE,
  PageType.LOCATION_PAGE,
  PageType.CONTACT_PAGE,
  PageType.ABOUT_PAGE,
  PageType.BLOG_POST,
  PageType.VIDEO_PAGE,
  PageType.UTILITY,
];

function getOptionsForVertical(vertical: string): PageType[] {
  if (vertical === "legal") return LEGAL_TYPES;
  return HOME_SERVICES_TYPES;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function PageTypeSelect({
  currentType,
  vertical,
  onReclassify,
}: PageTypeSelectProps) {
  const [pendingType, setPendingType] = useState<PageType | null>(null);
  const options = getOptionsForVertical(vertical);

  function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const newType = e.target.value as PageType;
    if (newType !== currentType) {
      setPendingType(newType);
    }
  }

  function handleConfirm() {
    if (pendingType) {
      onReclassify(pendingType);
      setPendingType(null);
    }
  }

  function handleCancel() {
    setPendingType(null);
  }

  return (
    <>
      <select
        value={currentType}
        onChange={handleChange}
        className="flex h-9 w-full rounded-md border border-white/[0.1] bg-[#0a0a1a] px-3 py-1 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2d8cf0]/50"
      >
        {options.map((type) => (
          <option key={type} value={type}>
            {pageTypeLabel(type)}
          </option>
        ))}
      </select>

      <Dialog
        open={pendingType !== null}
        onOpenChange={(open) => {
          if (!open) handleCancel();
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reclassify Page Type</DialogTitle>
            <DialogDescription>
              Reclassifying this page from{" "}
              <strong>{pageTypeLabel(currentType)}</strong> to{" "}
              <strong>{pendingType ? pageTypeLabel(pendingType) : ""}</strong>{" "}
              will regenerate its schema. Continue?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={handleCancel}>
              Cancel
            </Button>
            <Button onClick={handleConfirm}>Continue</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
