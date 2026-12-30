# FUZE — Split. Fuse. Done.

Cross-platform desktop download-manager frontend using React, TypeScript, Vite and Tauri.


## Desktop app

The desktop build downloads real files: segmented HTTP/HTTPS with up to 32 connections, pause, resume (also after a restart), a speed limit and live speed gauges. Files go to `Downloads/Fuze` unless you set a full folder path in Settings.

    npm ci
    npm run tauri dev      # run
    npm run tauri build    # installers

Needs Node 22+, Rust stable and the [Tauri prerequisites](https://tauri.app/start/prerequisites/).

**Not implemented yet:** video grabbing, torrents, queue and scheduler execution, browser extension, tray and auto-update. Those screens are still previews, as is everything when the app runs in a browser.

## Dedicated Library and Completed Workspaces

Phase F1 adds dedicated Library and Completed destinations with status filters, file/source search, sorting, download-detail navigation, responsive empty states and list-removal actions. See the [Phase F1 guide](docs/PHASE_F1_LIBRARY_COMPLETED_WORKSPACES.md) for the manual verification steps and preview-state boundary.

**Important:** these workspaces organize the existing local preview records. They do not scan or manipulate real files on disk; native file operations and live completion events require the Tauri engine.


## Download Experience

Phase F2 adds a single/batch URL intake flow, pre-add validation and review, duplicate URL and filename-conflict detection, skip or auto-rename policies, failed-transfer filters, retry actions and a detailed file-properties panel. See the [Phase F2 guide](docs/PHASE_F2_DOWNLOAD_EXPERIENCE.md) for the verification checklist.

**Important:** URL checks are local syntax and preview-record comparisons only. No remote metadata request or download is made. Retry controls update preview state; real HTTP retries/resume and filesystem overwrite handling require the native engine.


## Queue and Scheduler UX

Phase F3 adds drag-and-drop queue reordering with accessible move controls, queue priority and bandwidth policies, a weekly 24-hour scheduler timeline, overnight-window visualization, overlap warnings, bandwidth presets and local schedule persistence. See the [Phase F3 guide](docs/PHASE_F3_QUEUE_SCHEDULER_UX.md) for the manual verification checklist.

**Important:** Queue policies and ordering are local preview configuration. Scheduler rules persist in browser local storage but do not execute in the background. Native transfer priority, bandwidth enforcement, schedule execution and OS-level scheduling require the Tauri engine.

## Development

- npm install
- npm run dev
- npm run build

## Frontend foundation

- Responsive premium dashboard with dark and light themes.
- Download list, URL dialog, pause/resume, search and local UI state.
- Speedometer visualization and throughput history chart.
- Navigation surfaces for video grabber, queues, scheduler, torrents and settings.

The current dashboard uses local demo state. Keep the UI decoupled from the engine and connect typed Tauri commands/events when the Rust backend contract is ready.

## Design system

Phase 1 establishes the shared FUZE visual foundation in `src/styles/tokens.css` and `src/styles/foundation.css`, with reusable controls exported from `src/components/ui`. See [the Phase 1 design-system guide](docs/PHASE_1_DESIGN_SYSTEM.md) for token and component conventions.

## Dashboard and download management

Phase 2 adds status filters, sorting, search, per-item controls, multi-selection and bulk actions to the local preview download library. See [the Phase 2 dashboard guide](docs/PHASE_2_DASHBOARD_DOWNLOADS.md) for the interaction and demo-data boundaries.


## Advanced download details

Phase 3 adds a dedicated details workspace for each download, with an animated adaptive speedometer, per-connection progress breakdown, per-download throughput history, ETA and source/destination metadata. See [the Phase 3 details guide](docs/PHASE_3_DOWNLOAD_DETAILS.md) for the sample-data boundary and engine integration requirements.


## Add URL and Video Grabber

Phase 4 introduces an enhanced direct-link dialog with HTTP/HTTPS validation, source-host preview and an editable sanitized filename, plus a dedicated Video Grabber workspace with selectable resolution/audio presets and MP4/WebM output choices. See [the Phase 4 guide](docs/PHASE_4_ADD_URL_VIDEO_GRABBER.md) for interaction details and the engine boundary.

**Important:** these are frontend preview workflows. Add URL only inserts an item into local React state; it does not request the remote file or start a transfer. Video Grabber validates URL syntax and displays illustrative quality profiles; it does not contact media sites, inspect streams, extract media or bypass platform restrictions. Real metadata, format availability, file-size estimates, clipboard access and queue execution require the typed native-engine integration.


## Queues and Scheduler

Phase 5 adds interactive queue groups with per-queue connection-limit settings, enable/pause controls, download assignment and priority ordering, plus a recurring scheduler with weekly day selection, time windows, queue targets, bandwidth caps and start/pause actions. See [the Phase 5 guide](docs/PHASE_5_QUEUES_SCHEDULER.md) for the preview-state boundary and manual verification.

**Important:** queue settings and scheduler rules are local frontend state only. They do not throttle network connections, reorder real transfers or run in the background. The native engine must persist these settings and enforce queue/scheduler actions through typed commands and events.


## Torrent Manager

Phase 6 adds a dedicated peer-to-peer workspace with local magnet URI / direct .torrent URL validation, categorized torrent jobs, progress and swarm-stat previews, queue filters, pause/resume/remove/recheck preview controls and an inspector panel. See [the Phase 6 guide](docs/PHASE_6_TORRENT_MANAGER.md) for the validation rules and backend boundary.

**Important:** the torrent list and swarm figures are sample frontend state. Magnet links are parsed locally for their BitTorrent info hash and tracker-entry count; direct .torrent links are checked for URL shape only. FUZE does not contact trackers or DHT nodes, retrieve metadata, connect to peers, read torrent files, transfer pieces or seed payloads until the native BitTorrent engine is integrated.


## Video Grabber UX

Phase F5 upgrades Video Grabber into a source → output profile → download queue workflow, with local URL validation, metadata-pending states, selectable quality/container profiles, duration-scaled sample size estimates, sanitized output filenames and explicit Queued status handoff. See [the Phase F5 guide](docs/PHASE_F5_VIDEO_GRABBER_UX.md) for the manual checklist.

**Important:** no source website is contacted, no title or stream metadata is retrieved, and no media is extracted. Profiles and size estimates are illustrative. Queue handoff creates a local Queued preview record only; the permitted extractor and native transfer engine remain separate integrations.

## Preferences & Integration UX

Phase F6 adds Integrations, Permissions and Diagnostics sections to Settings. It separates saved frontend preferences from native OS permissions, engine connectivity and actual services. It includes a native-service readiness map, permission-purpose inventory and a user-triggered safe JSON diagnostic report. See [the Phase F6 guide](docs/PHASE_F6_PREFERENCES_INTEGRATION_UX.md) for the proposed contract and manual verification checklist.

**Important:** this branch is frontend-only and contains no Tauri/Rust command bridge or native providers. Integration cards are not live connection checks; permission states are not OS grants. The diagnostic export is generated locally and excludes download names, source URLs, destination paths, clipboard contents and file bytes. No telemetry is sent.

## Torrent UX Polish

Phase F4 expands the Torrent inspector with Overview, Files, Peers and Trackers tabs, selective file priorities for bundled preview manifests, per-torrent seeding preferences, separate Queued/Error filters and local preview persistence. See [the Phase F4 guide](docs/PHASE_F4_TORRENT_UX_POLISH.md) for the manual checklist and engine boundary.

**Important:** file manifests and peer snapshots are illustrative sample fixtures; newly added torrents remain metadata-pending. Tracker entries are numbered placeholders and are not contacted. File selection, seeding ratio targets and upload caps are local preview settings only. A native BitTorrent engine is still required for metadata retrieval, piece selection, peer connections, tracker/DHT activity and bandwidth enforcement.

## Advanced Settings and Preferences

Phase 7 introduces a categorized Preferences workspace for General, Appearance, Downloads, Network, Notifications, Privacy & Safety and Updates. Theme/accent color, compact layout, destination path, transfer limits, notification choices and other preferences are stored locally in the browser preview. See [the Phase 7 guide](docs/PHASE_7_ADVANCED_SETTINGS.md) for saved settings and native-integration boundaries.

**Important:** local preference storage does not apply operating-system startup/tray behavior, open a native folder picker, deliver system notifications, scan files, monitor the clipboard, check for updates or enforce network/connection limits. Those actions require native desktop services.


## History, Activity Log and Download Library

Phase 8 adds a History workspace with Library, Activity and Recently removed views. It includes library search and status filters, multi-select removal, restore actions, activity type/date filters, and a live Recent activity overview panel. Activity records and the recently removed preview list are saved in browser local storage. See the [Phase 8 guide](docs/PHASE_8_HISTORY_ACTIVITY_LIBRARY.md) for the manual verification checklist and data boundaries.

**Important:** this is a local frontend preview history. It does not index the filesystem, move or delete actual files, reveal files in the OS file manager, or receive confirmed native transfer events. The current downloads list remains in-memory preview state; only activity and recently removed entries are locally persisted.


## Import, Export, Backup and Restore

Phase 9 adds a versioned JSON backup workspace for preferences, download preview records, activity, recently removed records and queue definitions. Imports are schema-validated and capped at 10 MB before replacing local preview state. See [the Phase 9 guide](docs/PHASE_9_IMPORT_EXPORT_BACKUP.md).

**Important:** backups do not contain actual downloaded file bytes, native engine tasks, scheduler rules, torrent session state or OS-level settings. No remote upload occurs. Native backup storage and migrations remain part of the Rust/Tauri integration.


## State Architecture & Persistence

Phase F8 adds versioned, schema-checked local persistence for download previews, queue definitions, queue assignments/order, preferences, activity, removed items and scheduler rules. Legacy raw JSON values are read for compatibility. See [the Phase F8 guide](docs/PHASE_F8_STATE_PERSISTENCE.md).

**Important:** browser-local persistence preserves frontend preview data only. It does not persist native engine sessions, downloaded bytes, real transfer progress or filesystem state.


## Automated Testing Infrastructure

Phase F9 adds Vitest unit tests and runs them in GitHub Actions before the TypeScript and Vite production build. The initial suite covers versioned storage behavior, legacy compatibility and storage failure handling. See [the Phase F9 guide](docs/PHASE_F9_AUTOMATED_TESTING.md).


## UI Reliability & QA Hardening

Phase F10 adds an application-level recovery boundary, guarded root mounting and strict backup import validation for record shapes, unique IDs, safe URLs, numeric ranges and collection limits. The automated suite now covers backup validation and the recovery boundary. See [the Phase F10 guide](docs/PHASE_F10_UI_RELIABILITY_QA.md).

**Important:** CI does not replace hands-on browser, viewport, keyboard and assistive-technology checks; the manual F10 checklist remains to be run.


## Native API Contract & Adapter Layer

Phase F11 adds typed engine status, capability, download, and event contracts plus a transport-neutral adapter and a Tauri v2 transport. Browser mode remains explicitly unavailable and rejects native transfer actions. See [the Phase F11 guide](docs/PHASE_F11_NATIVE_ADAPTER_CONTRACTS.md).

**Important:** command/event identifiers are a proposed handoff contract and must be confirmed with the Rust implementation. This frontend branch contains no native engine commands or actual transfer execution.


## Production Polish & Frontend Completion

Phase F12 completes the frontend hardening pass with collision-resistant IDs, strict HTTP/HTTPS URL normalization, safe JSON export handling, production document metadata, supported Vite/Vitest/jsdom tooling and Recharts v3. CI now reports dependency advisories and blocks high/critical vulnerabilities. See [the Phase F12 guide](docs/PHASE_F12_PRODUCTION_POLISH.md).

**Important:** this completes the frontend code track, not the native transfer engine. Browser-local preview behavior stays clearly separated from the Tauri/Rust implementation.


## Frontend Release Status — Complete (F1–F14)

The FUZE frontend track is complete and merged to `main`. The final release includes the F1–F12 workspaces and hardening, plus the F13/F14 analog speedometer alignment correction shared by Overview and Download Details.

**Final CI verification on main:**
- 27 unit tests passed across 6 test files.
- TypeScript validation passed.
- Vite production build passed.
- Dependency security threshold passed; npm audit reported no known advisories.

**Frontend boundary:** FUZE currently provides the complete desktop frontend and a typed native-engine adapter contract. Actual HTTP downloads and resume, BitTorrent networking, media extraction, background scheduling, OS permissions, file-system operations and live transfer telemetry still require the separate Tauri v2 / Rust engine implementation. UI preview data must not be treated as a real transfer.
