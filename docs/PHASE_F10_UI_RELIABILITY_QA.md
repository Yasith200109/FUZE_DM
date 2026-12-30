# FUZE Phase F10 — UI Reliability & QA Hardening

## Delivered

- Adds a React error boundary around the application root.
- Adds a recovery screen with a reload action while retaining browser-local preview data.
- Adds a guarded root mount instead of relying on a non-null assertion.
- Adds forced-colors and keyboard-focus styling for the recovery screen.
- Extracts Backup & Restore validation into a pure validation module.
- Validates backup metadata, record shapes, unique IDs, collection limits, numeric ranges, preference primitives and HTTP/HTTPS source URLs before import can replace the current workspace.
- Expands unit tests to cover backup validation and error-boundary behavior.

## Security / reliability notes

- Backup imports remain local and size-limited to 10 MB at the file-input boundary.
- Invalid records and unsupported schema versions are rejected before the import callback runs.
- The error boundary logs render failures to the local console only; it does not upload telemetry or diagnostics.

## Manual QA checklist (not run by CI)

1. Force a render exception in a temporary test component and verify the recovery view.
2. Use Reload FUZE and confirm browser-local data is still present.
3. Import a valid backup and confirm the restored workspace values.
4. Import malformed JSON, unsupported schema versions, duplicate IDs, oversized collections and non-HTTP URL records; confirm they are rejected without replacing current data.
5. Check recovery screen at desktop and narrow mobile widths, with keyboard focus and forced-colors enabled.

## Verification boundary

CI runs automated tests and a production build. It does not launch the entire app for manual visual QA or verify screen-reader behavior. Human runtime checks remain required.
