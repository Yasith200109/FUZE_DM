# FUZE Phase F4 — Torrent UX Polish

Phase F4 extends the Phase 6 Torrent Manager without claiming that a BitTorrent engine is present.

## Delivered

- Adds dedicated Overview, Files, Peers and Trackers inspector tabs.
- Adds a selective-file workspace for the bundled sample manifests, including Select all / Select none, per-file High / Normal / Skip priority, selected-size totals and skipped-file visual states.
- Shows a clear metadata-pending empty state for newly added torrents that do not have a local sample manifest.
- Adds a peer snapshot table with peer IDs, client labels, progress, preview rates and connection labels. Every row is labelled as illustrative sample data.
- Adds tracker-entry visibility based on the count parsed from a magnet URI. The preview does not retain or contact announce URLs; entries are shown as numbered placeholders and marked Not contacted.
- Adds per-torrent seeding preferences: enable/disable seeding, target share ratio and upload cap (0 = unlimited).
- Persists the local torrent preview library and seeding preferences in versioned browser localStorage keys.
- Adds distinct Queued and Error status filters and counts.
- Resuming a completed 100% preview item restores it to Seeding instead of Downloading.
- Adds responsive styling for file lists, peer tables, tracker rows and inspector controls.

## Preview and native-engine boundary

All file manifests and peer details are illustrative fixtures for the bundled example torrents. Newly added torrents remain metadata-pending. No .torrent file is fetched, no metadata exchange occurs, and no files are read from disk.

The file selector records local preview choices only. A real engine must resolve metadata first, then accept file priorities before or during piece selection. It must safely map torrent paths into a user-approved download directory and prevent path traversal, symlink escapes and overwrite surprises.

Seeding preferences are saved in browser localStorage only. They do not pause a real seeding task, enforce a ratio threshold, cap upload bandwidth or change network activity. Those actions require typed Tauri/Rust commands and engine-reported state.

Peer rows are synthetic preview fixtures, not real IP addresses or connected users. Tracker rows are numbered placeholders; actual announce URLs, scrape results, tracker health and DHT status are not available.

## Manual verification checklist

1. Open Torrents and select a bundled example job.
2. Switch between Overview, Files, Peers and Trackers; confirm tab selection and counts update.
3. In Files, select and deselect individual entries, use Select all / Select none, and change High / Normal / Skip priority.
4. Confirm selected file count and selected-size total update, and skipped files are visibly de-emphasized.
5. Add a new magnet URI and confirm its Files tab shows metadata pending rather than fabricated contents.
6. Open Peers and confirm sample rows carry explicit sample labels.
7. Open Trackers and confirm entries say Not contacted and do not display fabricated announce URLs.
8. Change a torrent's seeding toggle, ratio target and upload cap; reload the app and confirm both torrent list and policies persist locally.
9. Confirm Queued and Error filters/counts are separate from Downloading.
10. Resume a completed preview torrent and confirm it returns to Seeding.
11. Confirm the engine-not-connected notice remains visible and that all sample data is identified as preview-only.
