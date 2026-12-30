# FUZE Phase 6 — Torrent Manager

Phase 6 introduces a dedicated Torrent Manager workspace within the existing FUZE desktop shell.

## Torrent library

- Sample torrent jobs covering Downloading, Seeding, Paused and Completed states.
- Filters for All, Downloading, Seeding, Paused and Completed.
- Search by torrent name, info hash or category.
- Sort by recently added, name, size or share ratio.
- Progress bar and downloaded amount.
- Download and upload throughput previews.
- Seed / peer counts and status badges.
- Summary cards for sample download speed, upload speed, total peers and jobs.
- Select a torrent to open its inspector with info hash, availability, seeds/peers, ratio, uploaded amount, tracker-entry count and added time.

## Add torrent source validation

The Add Torrent dialog accepts two source shapes:

1. A `magnet:` URI with a BitTorrent `xt=urn:btih:` topic containing either a 40-character hexadecimal or 32-character base32 info hash. A display name (`dn`) and tracker entries (`tr`) are used when available.
2. A direct HTTP or HTTPS URL whose path ends with `.torrent`. Embedded credentials and non-web schemes are rejected.

Accepted sources are added to the local preview library as Queued entries with metadata pending. The dialog supports assigning a local category. It does not retrieve remote content.

## Preview actions

- Pause or resume an item in local React state.
- Remove an item from the local library.
- Clear completed entries.
- Run a recheck preview action with an explicit note that no pieces or files were read.
- Refresh sample stats without making tracker requests.

## Data and engine boundary

All torrent records, categories, peer counts, seed counts, speeds, availability, ratios and progress values are sample data or local UI state. No tracker, DHT, peer or web request is made by this workspace. A syntactically valid magnet URI does not establish that a torrent exists, has reachable peers, is safe, or is legally distributable. A direct .torrent URL is not fetched.

The native BitTorrent integration will need typed commands/events for adding magnet and torrent-file sources, metadata resolution, torrent lifecycle state, piece verification, peer/seed telemetry, transfer rates, seeding policy, tracker/DHT status and removal behavior. It must enforce configured download paths, safe file operations, user-controlled seeding and applicable copyright/access restrictions. The frontend should render engine-reported data rather than treating the sample values as live.

## Manual verification checklist

1. Add a valid 40-character hexadecimal or 32-character base32 magnet URI.
2. Confirm the display name and tracker-entry count are parsed locally when present.
3. Reject magnet URIs with missing or malformed BitTorrent info hashes.
4. Accept an HTTP(S) URL with a `.torrent` path and reject non-.torrent paths or embedded credentials.
5. Confirm newly added entries appear as Queued with metadata pending.
6. Search using a torrent name, category and info hash.
7. Filter by each status and sort by name, size or ratio.
8. Select a row and inspect its metadata panel.
9. Pause/resume a preview job, remove an entry, and clear completed entries.
10. Confirm no UI labels imply real tracker connections, peer transfers, piece verification or seeding.
