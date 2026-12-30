# FUZE Phase 2 — Premium Dashboard & Download Management

Phase 2 extends the Phase 1 design system into a more complete dashboard and a usable local download-library experience.

## Dashboard summary

- Active, paused, completed and average-progress metrics are derived from the current local demo list.
- Speedometer and throughput chart are explicitly labeled as preview/sample data until live engine events are connected.
- Overview presents the active/paused queue at a glance and links into the full library.
- Counts and summary metrics update when local preview items are paused, resumed or removed.

## Download library

- Filter tabs: All, Active, Paused and Completed, each with a count.
- Sorting: Recently added, Name A–Z, Largest first and Progress.
- Search is applied across the download names.
- Individual selection and select-all-visible are supported.
- Bulk pause, bulk resume, remove selected and clear-selection actions are available.
- Individual pause/resume controls are disabled for completed items.
- Individual remove is available for every item.
- Empty states distinguish an empty library from a search/filter with no matches and provide a reset action.

## Interaction quality

- Download rows are keyboard focusable.
- Checkboxes have per-file accessible names.
- Toolbar controls expose pressed/toolbar states.
- Controls reuse the Phase 1 Button, IconButton and StatusBadge components.
- Responsive filters and bulk controls wrap for narrower windows.

## Data boundary

All download list mutations in this phase update local React demo state only. Removing an item removes it from the preview list; it does not delete any file from disk. Pause/resume controls do not call a real transfer engine. Speed values and chart points are sample UI data, not live network measurements.
