# FUZE Phase F12 — Production Polish & Frontend Completion

## Delivered

- Adds collision-resistant browser-side IDs with UUID support and a deterministic fallback for restricted webviews.
- Replaces timestamp/random fragments for activity, download, queue, scheduler and torrent entity IDs.
- Adds a shared HTTP/HTTPS URL normalizer that strips fragments and default ports and rejects unsupported protocols and embedded credentials.
- Uses the normalizer in direct download intake and video queue handoff.
- Centralizes JSON/Blob downloads; exported filenames are sanitized and object URLs are revoked after the browser has time to process the click.
- Uses the shared export helper for Backup & Restore and Diagnostics.
- Adds referrer and color-scheme document metadata.
- Adds unit tests for ID generation and URL normalization.
- Upgrades Vite to 6.4.6, Vitest to 5.1.2 and jsdom to 31.3.0 to clear reported security advisories.
- Upgrades Recharts to maintained v3.11.3 and validates the chart usage with the production build.
- Adds a CI dependency-audit report and fails the pipeline on high or critical dependency advisories.

## Runtime verification checklist

1. Add links with default ports and URL fragments; confirm normalized duplicates are detected.
2. Try FTP, file URLs and URLs containing embedded credentials; confirm they are rejected.
3. Add multiple items rapidly and confirm generated IDs are unique.
4. Export and restore a backup; confirm the JSON file downloads and validates.
5. Export diagnostics; confirm the safe report downloads locally and contains no download names, source URLs or destination paths.
6. Check the desktop/webview runtime with the restricted URL API fallback path.

## Completion boundary

F12 closes the frontend implementation hardening track through shared contracts, test infrastructure and production-safe preview boundaries. Browser-local preview state is still not a native engine, database, or multi-device sync system. Real downloads, torrents, extractor providers, OS permissions, clipboard integration and background scheduling require the separate Rust/Tauri implementation.

## Manual QA status

GitHub CI verifies dependency audit policy, tests and the TypeScript/Vite build. Full in-browser visual QA, Windows WebView testing, screen-reader verification and actual Tauri command/event integration have not been performed by this code-editing workflow.
