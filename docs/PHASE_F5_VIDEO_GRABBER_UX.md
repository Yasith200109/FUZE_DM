# FUZE Phase F5 — Video Grabber UX

Phase F5 upgrades the Video Grabber into a clearer source → output profile → download queue workflow while keeping the media extractor boundary explicit.

## Delivered

- Reworks source intake into a dedicated source panel with local URL validation, source host/path summary, protocol indicator, edit-link action and separate link-valid / metadata-pending states.
- Makes it explicit that a valid URL shape does not mean the media source is supported, reachable or analyzed.
- Improves output-profile comparison for 4K, Full HD, HD and audio-only presets, including profile bitrate, codec and container details.
- Adds a 1–180 minute source-duration control. Estimated sizes scale the bundled sample 10-minute size references; the UI labels these values as illustrative estimates, not source measurements.
- Adds MP4 / WebM container selection for video and keeps audio-only output in M4A.
- Adds an editable, sanitized output filename with extension preview.
- Hands the selected profile and filename into Downloads as a distinct **Queued** preview item, with zero progress and no active transfer claim.
- Adds Queued status support to the shared status badge, Download Details, Downloads filters, bulk resume behavior and Library filters/counts.
- Adds responsive F5 styling and documents manual verification.

## Preview and native-engine boundary

Source validation is local URL parsing only. FUZE does not call the source website, retrieve page titles/thumbnails, discover media manifests, check available resolutions/codecs, estimate source duration, extract audio/video, download media or bypass platform restrictions.

Quality profiles and file sizes are illustrative samples. Duration scaling is a front-end approximation based on the bundled 10-minute sample profile values, not actual stream bitrate data.

Queue handoff creates a local preview download record with Queued status. Starting it only changes frontend state; real media extraction and file transfer require a permitted extractor/source adapter, native processing pipeline and the standard transfer engine. Supported-source checks must be implemented against lawful, authorized sources and platform terms.

## Manual verification checklist

1. Submit an invalid value and confirm the inline URL error is shown.
2. Submit a syntactically valid HTTP/HTTPS URL and confirm the host/path summary says URL format accepted while metadata remains pending.
3. Edit the source link and confirm the profile screen returns to source validation.
4. Select 4K, Full HD, HD and Audio only and confirm the active profile / codec summary changes.
5. Adjust source duration from 1 to 180 minutes and confirm all sample size estimates scale consistently.
6. Switch between MP4 and WebM for video; confirm audio-only remains M4A.
7. Edit the output filename; confirm reserved filename characters are sanitized and the chosen extension is displayed.
8. Add the selected item to the download queue; confirm it appears in Downloads with Queued status, zero progress and the requested output filename.
9. Start a queued preview item from its row action and confirm the state changes to the local Downloading preview state.
10. Confirm queued records appear in the Downloads and Library filters and can be inspected in Download Details.
11. Confirm extractor-not-connected notices remain visible and no remote requests are made.
