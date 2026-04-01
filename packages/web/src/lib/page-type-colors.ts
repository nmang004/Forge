/**
 * Page type badge colors and labels for the classification review UI.
 * Consumed by SummaryBar, PageRow, GroupedSummary, and ConfidenceBadge.
 */

import { PageType } from "@forge/engine";

/** Tailwind classes for page type badge backgrounds and text (dark-mode compatible). */
export const pageTypeBadgeClass: Record<PageType, string> = {
  [PageType.HOMEPAGE]: "bg-slate-500/15 text-slate-300 border-slate-500/30",
  [PageType.SERVICE_AREA_PARENT]: "bg-blue-500/15 text-blue-300 border-blue-500/30",
  [PageType.SERVICE_AREA_CHILD]: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  [PageType.SERVICE_LINE]: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  [PageType.ATTORNEY_PROFILE]: "bg-purple-500/15 text-purple-300 border-purple-500/30",
  [PageType.PRACTICE_AREA]: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
  [PageType.LOCATION_PAGE]: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  [PageType.CONTACT_PAGE]: "bg-teal-500/15 text-teal-300 border-teal-500/30",
  [PageType.ABOUT_PAGE]: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
  [PageType.BLOG_POST]: "bg-orange-500/15 text-orange-300 border-orange-500/30",
  [PageType.VIDEO_PAGE]: "bg-pink-500/15 text-pink-300 border-pink-500/30",
  [PageType.UTILITY]: "bg-zinc-500/15 text-zinc-400 border-zinc-500/30",
  [PageType.UNCLASSIFIED]: "bg-rose-500/15 text-rose-300 border-rose-500/30",
};

/** Human-readable labels for page types. */
export function pageTypeLabel(type: PageType): string {
  switch (type) {
    case PageType.HOMEPAGE:
      return "Homepage";
    case PageType.SERVICE_AREA_PARENT:
      return "Service Area";
    case PageType.SERVICE_AREA_CHILD:
      return "Service Area (Child)";
    case PageType.SERVICE_LINE:
      return "Service Line";
    case PageType.ATTORNEY_PROFILE:
      return "Attorney Profile";
    case PageType.PRACTICE_AREA:
      return "Practice Area";
    case PageType.LOCATION_PAGE:
      return "Location";
    case PageType.CONTACT_PAGE:
      return "Contact";
    case PageType.ABOUT_PAGE:
      return "About";
    case PageType.BLOG_POST:
      return "Blog Post";
    case PageType.VIDEO_PAGE:
      return "Video";
    case PageType.UTILITY:
      return "Utility";
    case PageType.UNCLASSIFIED:
      return "Unclassified";
  }
}
