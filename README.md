# FUZE — Split. Fuse. Done.

Cross-platform desktop download-manager frontend using React, TypeScript, Vite and Tauri.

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
