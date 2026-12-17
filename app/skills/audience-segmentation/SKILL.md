---
name: audience-segmentation
description: Design DYNAMIC rule-based or STATIC customer segments in FavCRM, preview matching headcounts with preview_segment_count before saving, and inspect segment members safely.
---

# Customer Audience Segmentation

1. **Audit existing audiences first:** Call `list_segments`, `get_segment`, and `get_segment_members` to understand live headcounts and existing rules before creating overlapping segments.
2. **Always preview dynamic counts before saving:** For `DYNAMIC` segments, build `criteria: { operator: "AND" | "OR", conditions: [...] }` using supported types (`TOTAL_SPENDINGS`, `TOTAL_POINTS`, `VISIT_COUNT`, `DAYS_SINCE_LAST_ORDER`, `DAYS_SINCE_JOINED`, `PASS_STATUS`, `CUSTOM_FIELD`) and call `preview_segment_count` so the owner sees the exact audience size first.
3. **Manage static lists intentionally:** For `STATIC` segments, assign curated CRM account IDs with `set_segment_members` (note that calling `set_segment_members` converts a segment to `STATIC`).
4. **Confirm deletions explicitly:** `delete_segment` permanently removes the segment definition; confirm with the owner before removing any segment referenced by campaigns.
5. **Open in Chat Canvas:** Use `canvas_open` with `app: "campaigns"`, `view: "segments"` or `view: "segment"`, `params: { id: "<segmentId>" }`.
