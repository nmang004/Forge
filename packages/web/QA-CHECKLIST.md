# Forge QA Checklist

## Input Wizard (Build 4)
- [ ] Domain input accepts bare domains
- [ ] Domain input accepts full URLs
- [ ] Domain input accepts sitemap URLs
- [ ] Empty domain shows validation error
- [ ] Invalid domain (no dot) shows validation error
- [ ] Advanced options collapse/expand
- [ ] Vertical selector works (auto-detect, home services, legal)
- [ ] Browser rendering toggle works
- [ ] LLM enrichment toggle works
- [ ] Exclusion patterns are editable
- [ ] Custom patterns can be added
- [ ] Default patterns can be removed
- [ ] Reset to defaults works
- [ ] Submit redirects to /jobs/{id}
- [ ] Submit error shows inline message

## Progress View (Build 4)
- [ ] Phase indicator shows current phase highlighted
- [ ] Completed phases show green checkmarks
- [ ] Future phases are grayed out
- [ ] Progress bar pulses during discovery (indeterminate)
- [ ] Filtering summary appears after discovery
- [ ] Stats display shows total, filtered, actionable counts
- [ ] Elapsed timer counts up
- [ ] Polling stops when job completes

## Classification Review (Build 4)
- [ ] Summary bar shows correct type counts
- [ ] Page type badges have correct colors
- [ ] Clicking a badge toggles filter
- [ ] URL search filters results as typed
- [ ] View mode toggle switches grouped/flat
- [ ] Grouped summary shows for 200+ page jobs
- [ ] Grouped summary cards show count and examples
- [ ] "View all" button filters to that type in flat view
- [ ] Page tree shows URL path, type badge, confidence, method
- [ ] Inherits-from indicator shows on child pages
- [ ] Tooltips show full URL on hover
- [ ] Pagination shows 50 rows per page
- [ ] Pagination respects active filters
- [ ] Empty filter state shows "No pages match" message
- [ ] Clear filters resets everything

## Schema Review (Build 7)
- [ ] Summary bar shows validation status counts (valid/warning/error/skipped)
- [ ] Summary bar view toggle switches between status and type counts
- [ ] Clicking summary badge filters the page tree
- [ ] Expanding a row shows the schema detail panel
- [ ] Only one row expanded at a time
- [ ] Schema tabs show correct schema types per page
- [ ] Field-level editor shows all fields with confidence indicators
- [ ] Confidence dots display correct fill and color
- [ ] AI-generated fields show badge
- [ ] Validation warnings display inline below affected fields
- [ ] Raw JSON toggle shows formatted JSON-LD
- [ ] Editing a field updates the JSON-LD
- [ ] Raw JSON edits sync back to form view
- [ ] Invalid JSON shows error state in raw editor
- [ ] Modified schemas show pencil icon on row
- [ ] "You have X modified schemas" banner appears when edits exist
- [ ] Copy button copies JSON-LD wrapped in script tags
- [ ] Copy All copies all schema blocks for a page
- [ ] "Copied!" confirmation appears for 2 seconds
- [ ] Bulk export generates ZIP with correct structure
- [ ] Filtered export only includes matching pages
- [ ] Manifest CSV has correct data
- [ ] Existing schema comparison tab appears when existing schema detected
- [ ] Diff highlighting: green for new, red for removed, amber for changed
- [ ] Page type reclassification dropdown works
- [ ] Reclassification triggers schema regeneration
- [ ] Confirmation dialog appears before reclassification
- [ ] Re-extract button appears on failed extraction pages
- [ ] Re-extract triggers re-processing and updates results
- [ ] Report Issue modal opens with correct data
- [ ] Issue submission fires Slack webhook
- [ ] "Reported" badge appears after submission
- [ ] Escape key closes expanded row
- [ ] Navigate away warning when edits exist
- [ ] Existing schema filter works in filter bar
- [ ] LLM usage stats appear in summary bar
- [ ] Completion banner shows valid/warning/error counts
- [ ] Export All and Export Valid Only buttons work

## Error Handling
- [ ] Invalid domain shows error in input wizard
- [ ] Failed job shows error view with message and phase
- [ ] "Start New Job" button works from error view
- [ ] 404 job ID shows not-found state
- [ ] "Start a New Job" link works from not-found

## Responsive
- [ ] Input wizard usable at 768px
- [ ] Page tree doesn't overflow horizontally
- [ ] Summary badges wrap on narrow screens
- [ ] Grouped summary cards reflow to single column
- [ ] Schema detail panel stacks vertically on narrow screens
- [ ] Comparison view stacks vertically below 1024px
- [ ] Copy buttons remain accessible at all widths
