# FUZE Phase 8 — History, Activity Log & Download Library

Phase 8 adds a dedicated workspace for reviewing local preview activity, managing the current download list and restoring items moved out of that list.

## History workspace

- Dedicated History & Library navigation entry.
- Library, Activity and Recently removed tabs.
- Library filters for all, active, paused and completed entries.
- Search across file names and source hosts.
- Multi-select and move-to-removed actions.
- Activity filters by event type and time range (24 hours, 7 days, 30 days or all time).
- Activity search, newest-first ordering and clear-history confirmation.
- Recently removed list with restore actions and a separate clear-list confirmation.
- Overview Recent activity panel displays the same live local events.

## Activity tracking and local persistence

- App actions create entries when a preview download is added or queued, paused, resumed, moved to recently removed or restored.
- Activity events are newest first and capped at 250 entries.
- Activity history is stored in browser local storage under fuze.activity.v1.
- Recently removed preview entries are stored under fuze.removed-downloads.v1.
- The current downloads collection remains part of the existing in-memory download preview state; it is not made durable by this phase.
- Clearing the activity history or recently removed list only clears the corresponding local preview records.

## Important implementation boundary

Phase 8 does not access the filesystem, delete or move actual files, inspect disk usage, reveal items in the operating system file manager, or synchronize a native engine history database. Moving an item to Recently removed only removes it from the frontend preview list and stores enough local data to restore it. Restoring returns that preview entry to the list. Activity records describe actions taken in this local frontend preview, not confirmed native transfer events.

Native downloads, on-disk library indexing, file deletion/recycle-bin integration, download completion events, OS reveal/open actions and cross-device history require the Tauri/Rust engine and a defined typed command/event contract.

## Manual verification checklist

1. Open History from the sidebar and confirm Library, Activity and Recently removed tabs render.
2. Search by file name and source host; test the Active, Paused and Completed filters.
3. Select multiple library items and move them to Recently removed.
4. Restore a removed item and confirm it returns to the library.
5. Add a URL from the New Download dialog and confirm an Added event is recorded.
6. Pause and resume items from the list or details view and confirm matching events appear.
7. Open Activity, filter by type, search event details and change the date range.
8. Clear activity history and verify its confirmation step.
9. Clear the Recently removed list and verify its confirmation step.
10. Open the Overview and confirm Recent activity reflects the same events.
11. Refresh the frontend and confirm activity and recently removed preview records persist.
12. Confirm no UI implies that files were actually downloaded, moved, restored or deleted on disk.
