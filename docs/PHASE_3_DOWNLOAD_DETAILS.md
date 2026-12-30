# FUZE Phase 3 — Advanced Download Details

Phase 3 introduces a dedicated details workspace opened by activating a row in the download library.

## Download overview

- File identity, source hostname, total size and transfer status.
- Overall progress with downloaded and remaining byte calculations.
- Estimated completion time based on the preview throughput.
- Proposed destination path under the user's Downloads directory.
- Pause/resume and remove-from-list actions using the current local demo state.
- Folder reveal is visibly disabled until the Tauri desktop integration exists.

## Adaptive analog speedometer

- Animated needle with spring motion.
- Violet-to-cyan progress arc and digital MB/s readout.
- Automatic scale selection across 10, 25, 50, 100, 250, 500, 1,000, 2,000, 5,000 and 10,000 MB/s ranges.
- Hysteresis around scale changes to avoid distracting scale oscillation.
- Peak, session-average and active-connection summary.

## Connections and history

- Four illustrative connection rows with endpoint labels, per-connection percentage, received/total chunk size and sample throughput.
- Per-download history chart with an adaptive data profile.
- Active, paused and completed states are represented distinctly.
- Responsive layout for narrower desktop windows.

## Data boundary

Connection endpoints, per-connection speeds, graph points and speedometer values are deterministic UI preview data. ETA is calculated from the preview speed and the local file-size values. These are not live measurements and do not represent real network connections yet. Phase 4+ backend integration should replace these props with typed Tauri commands and events, and expose destination folder actions through the desktop shell.
