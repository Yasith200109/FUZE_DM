# Phase F2 — Download Experience

## Scope

Phase F2 improves the frontend download-intake and item-management journey. All actions remain local preview actions until the Tauri download engine is connected.

## Delivered

### Single and batch URL intake
- Keeps the single-link flow and adds a Batch URLs mode.
- Accepts one HTTP/HTTPS URL per line; ignores blank lines.
- Validates syntax locally and rejects malformed, non-HTTP(S), and credential-bearing URLs.
- Suggests a safe filename from the final URL path segment.
- Lets users edit a single-link filename; the suggestion continues to track URL changes until manually edited.
- Shows a pre-add review list with ready, duplicate, filename-conflict and invalid states.

### Duplicate and filename-conflict handling
- Compares normalized URL records (including removal of URL fragments and default ports).
- Detects duplicate entries already stored by FUZE and duplicate links within the current batch.
- Detects filename collisions in the current local list and batch.
- Offers two explicit policies: skip conflicts, or keep both by automatically assigning a numbered filename.
- Rechecks conflicts in the app-level add handler before creating preview records.

### Failed and retry experience
- Adds a distinct Failed transfer status and filter.
- Adds row-level and bulk retry actions.
- Adds a failed-state explanation and retry action in Download Details.
- Tracks retry attempts on preview records and clears the previous preview error when retry is requested.
- Includes a clearly-labelled sample failed record so the failed/retry state can be reviewed immediately.

### Download properties
- Adds a file-properties panel with filename, inferred file type, source URL, proposed destination, date added and retry count.
- Legacy sample entries without a captured URL or timestamp are labelled as unavailable rather than inventing metadata.

## Manual verification

1. Open Add download → Single URL; paste a valid HTTP(S) URL and confirm the suggested filename follows the URL until manually edited.
2. Confirm malformed, non-HTTP(S) and credential-bearing URLs are rejected.
3. Paste multiple URLs in Batch URLs mode, one per line; confirm blank lines are ignored and the review counts are updated.
4. Repeat one URL within the batch and confirm it is marked Duplicate.
5. Add a URL matching an existing FUZE item and confirm duplicate detection.
6. Use a different URL with a filename already in the library and confirm it is marked Name conflict.
7. Select Skip conflicts and verify only new items are added.
8. Select Keep both and verify colliding filenames receive a numbered suffix without replacing the existing item.
9. Open the seeded failed sample from Downloads or Library; confirm Failed status, retry information and error message are shown.
10. Use Retry from the row and Details page, and use bulk Retry failed; confirm the preview status returns to Downloading and retry count increments.
11. Open a newly added item and verify its source URL, filename, type and added timestamp appear in File properties.
12. Check Library and History filters, details navigation, light/dark theme and narrow layouts.

## Data and engine boundary

The URL parser and collision checks run locally against FUZE preview records. FUZE does not make a HEAD/GET request, verify that the URL is downloadable, inspect headers, check remote file size, or start an HTTP transfer. The retry controls update local preview state only. Actual retry/resume, server-side filename conflict resolution, disk-space checks, overwrite confirmation, file metadata, destination selection and filesystem safety checks must be implemented by the native engine and exposed through typed commands/events.
