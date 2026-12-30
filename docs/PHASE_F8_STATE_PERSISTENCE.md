# FUZE Phase F8 — State Architecture & Persistence

## Delivered

- Added a shared, versioned browser-storage utility with safe read/write boundaries.
- Existing raw JSON values are accepted as legacy data and are upgraded to a versioned envelope on the next write.
- Invalid JSON, unsupported storage schema versions, malformed values, unavailable storage and quota errors fall back safely without crashing the workspace.
- Persisted the primary download preview library and queue definitions across reloads.
- Persisted queue-to-download assignments and queue ordering.
- Routed existing Preferences, Activity, Recently Removed and Scheduler storage through the shared persistence helper.
- Added runtime shape checks for downloads, activity records, removed items, queue definitions, preferences and schedule rules.

## Storage keys

| Key | Data |
|---|---|
| `fuze.downloads.v1` | Download preview records |
| `fuze.queues.v1` | Queue definitions |
| `fuze.queue-assignments.v1` | Download-to-queue assignments |
| `fuze.queue-order.v1` | Per-queue ordering |
| `fuze.preferences.v1` | User preferences |
| `fuze.activity.v1` | Activity records |
| `fuze.removed-downloads.v1` | Recently removed preview records |
| `fuze.scheduler.rules.v1` | Scheduler rules |

## Validation

- New writes use a `schemaVersion`, `savedAt` and `data` envelope.
- Reads accept the previous raw JSON format for backwards compatibility.
- Data is validated before entering React state; invalid or unknown schema versions use safe defaults.
- Persistence remains local to the browser preview and is not a native database or cross-device sync service.

## Manual verification checklist

1. Add a download preview, reload the app and confirm the item remains.
2. Pause/resume an item and reload; confirm its preview state remains.
3. Create a queue, assign items and reorder them; reload and confirm the queue setup remains.
4. Change appearance/preferences, create activity and remove an item; reload and check each workspace.
5. Create or edit a scheduler rule; reload and confirm it remains.
6. Test with browser storage disabled or full; confirm the UI stays usable.
7. Seed an invalid or unsupported storage value and confirm safe defaults are used.

## Scope boundary

This phase persists browser preview data only. It does not persist native engine sessions, downloaded file bytes, filesystem state, torrent sessions, actual transfer progress or desktop OS settings. Those belong to the native Tauri/Rust layer.
