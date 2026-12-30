# FUZE Phase F9 — Automated Testing Infrastructure

## Delivered

- Adds Vitest as the frontend unit-test runner.
- Adds `npm run test` for watch-mode development and `npm run test:ci` for deterministic CI runs.
- Adds a Node-environment test configuration under `vitest.config.ts`.
- Adds persistence unit tests covering versioned writes, envelope round-trips, legacy raw JSON compatibility, malformed JSON, unsupported schema versions, invalid payload shapes and storage write failures.
- Extends GitHub Actions to run unit tests before the TypeScript/Vite production build.

## Commands

```bash
npm install
npm run test
npm run test:ci
npm run build
```

## Coverage boundary

The current automated suite focuses on the shared persistence utility. It is not a claim that every UI flow has unit or end-to-end coverage. Manual browser verification remains necessary for visual layout, keyboard interaction, dialogs, viewport breakpoints and screen-reader behavior.

## Future test expansion

- Add component tests for Settings, queues, scheduler, torrent filters and Backup & Restore.
- Add browser-level end-to-end coverage after the desktop/browser runtime strategy is finalized.
- Add native command/event integration tests alongside the Tauri/Rust engine.
