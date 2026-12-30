# FUZE Phase F6 — Preferences & Integration UX

Phase F6 makes the boundary between saved frontend preferences and actual desktop/native capabilities explicit. It adds Integration, Permissions and Diagnostics sections to the Settings workspace.

## Delivered

### Integrations
- Shows the native desktop shell/command bridge as unavailable in this frontend-only branch.
- Adds readiness cards for HTTP/HTTPS transfers, BitTorrent, permitted media extraction, desktop services, filesystem access and clipboard access.
- Describes the native capability each adapter must provide without presenting mock connection results as live status.
- Adds a proposed typed integration contract reference for engine status, transfer actions, torrent operations, media inspection, permissions and progress/state events.

### Permissions
- Adds a permission inventory for filesystem access, clipboard reads, notifications, startup/system tray and completed-file scanning.
- Separates a saved user preference (for example, clipboard monitoring enabled) from an OS permission grant or a working native provider.
- States explicitly that no operating-system permission prompts are requested by this frontend preview.
- Documents the principle of requesting permissions just in time, explaining purpose and allowing revocation.

### Diagnostics
- Adds a runtime summary for FUZE Desktop 0.1.0, browser preview mode, unavailable native bridge and browser-local preference storage.
- Adds a user-triggered JSON report export generated locally in the browser.
- The export contains schema/version/time, preview runtime/integration states and a small set of non-sensitive appearance/feature preference flags.
- The report deliberately excludes download names, source URLs, destination paths, clipboard contents and downloaded file bytes. No network upload occurs.
- Existing diagnostics-sharing preference remains a local configuration value; it does not enable telemetry from this frontend.

## Proposed native contract

These are design targets only; no commands/events are implemented in this frontend phase.

| Concern | Proposed command/event family |
|---|---|
| Engine health | `engine.get_status` |
| HTTP transfer lifecycle | `download.start`, `download.pause`, `download.resume`, `download.cancel` |
| Torrent lifecycle | `torrent.add`, `torrent.set_file_priority` |
| Media adapter | `media.inspect`, `media.prepare` |
| Permission state | `permission.status`, `permission.request` |
| Engine events | `engine.event.progress`, `engine.event.state`, `engine.event.error` |

Recommended engine status values should be explicit and observable (connected, unavailable, starting, error). Permission state should distinguish not requested, granted, denied and unavailable. UI components should subscribe to typed engine state/events; they should not assume a setting toggle has activated an OS capability.

## Native-engine boundary

The inspected project branch contains the React/Vite frontend but no `src-tauri` directory, Rust command bridge or native provider. Integration status cards therefore describe the current build as unavailable/not connected. They do not poll a nonexistent service or claim that the operating system has granted access.

Preference values remain stored in browser localStorage by the existing Settings implementation. Startup registration, tray lifecycle, notifications, clipboard monitoring, file dialogs/scanning, network transfers, torrent activity, media extraction, update installation and telemetry transport remain native implementation work.

## Manual verification checklist

1. Open Settings and navigate to Integrations, Permissions and Diagnostics.
2. Confirm each integration card clearly reports Not connected and explains the required native provider.
3. Confirm the proposed command/event names are described as design targets, not implemented functionality.
4. Toggle clipboard, notification, startup/tray and file-scan preferences in their existing Settings sections; confirm the Permissions inventory reflects the saved preference but continues to show native access unavailable.
5. Confirm the page states that it has not requested any OS permissions.
6. Export the diagnostic JSON report and inspect it locally.
7. Confirm the report includes app/runtime/integration state and selected non-sensitive preference flags.
8. Confirm no download names, source URLs, destination paths, clipboard data or file bytes appear in the report.
9. Confirm the report export does not upload anything or enable telemetry.
10. Confirm the existing reset-preferences action remains available.
