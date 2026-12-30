# FUZE Phase F11 — Native API Contracts & Adapter Layer

## Delivered

- Adds shared TypeScript contracts for engine status, capabilities, download requests/results and progress/state/error events.
- Defines one command registry for the HTTP download, torrent, media and permission command families.
- Adds a transport-neutral engine adapter so UI-facing code depends on typed operations rather than direct Tauri imports.
- Adds a strict browser preview adapter: status is unavailable, all engine capabilities are false and transfer commands reject with `EngineUnavailableError`.
- Adds a Tauri v2 transport implementation using `@tauri-apps/api/core` and `@tauri-apps/api/event`.
- Runtime selection checks for the Tauri internal marker; ordinary browser sessions remain preview-only.
- Adds adapter unit tests for preview behavior, native command forwarding and event unsubscription.

## Contract registry

| Area | Contract |
|---|---|
| Engine status | `engine.get_status` |
| HTTP transfers | `download.start`, `download.pause`, `download.resume`, `download.cancel` |
| BitTorrent | `torrent.add`, `torrent.set_file_priority` |
| Media | `media.inspect`, `media.prepare` |
| Permissions | `permission.request`, `permission.status` |
| Events | `engine.event.progress`, `engine.event.state`, `engine.event.error` |

## Integration handoff

The command and event names are the frontend contract proposal. The Rust implementation must confirm exact command identifiers, argument shapes, return values, event payloads and error codes before production wiring. Do not treat this adapter's existence as proof that a native engine is present.

The current repository still does not include the Tauri shell or Rust command implementations. UI workspaces remain preview mode until those pieces exist and are connected deliberately.

## Verification

- Unit tests use a fake transport to verify command forwarding and listener cleanup.
- Browser preview adapter verifies unavailable status and rejected transfer commands.
- CI test/build checks do not execute commands in a desktop runtime; actual Tauri integration testing remains for the native project.
