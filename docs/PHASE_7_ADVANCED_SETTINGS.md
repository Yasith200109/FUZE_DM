# FUZE Phase 7 — Advanced Settings & Preferences

Phase 7 replaces the minimal Settings placeholder with a categorized Preferences workspace.

## Categories and included controls

### General
- Open at system startup.
- Start minimized.
- Close to system tray.
- Notes explain that these controls require native desktop window/startup integration.

### Appearance
- Dark and Light themes, applied immediately.
- Accent colors: Electric Violet, Signal Cyan and Laser Blue.
- Compact download-row density.
- Theme/accent/compact preferences are applied to the running frontend.

### Downloads
- Editable default download destination field.
- Browse action clearly indicates that the native folder picker is pending.
- Auto-resume, retry-failed and confirm-before-remove preferences.
- Maximum active downloads (1–20).
- Connections per download (1–32).

### Network
- Download and upload speed limits (MB/s); zero means unlimited.
- Connection budget controls shared with the Downloads preferences.
- Clear explanation that no network traffic is throttled in frontend preview mode.

### Notifications
- Master notification switch.
- Download-completed and download-failed event preferences.
- Optional notification sound preference.
- Native notification permission/delivery boundary clearly explained.

### Privacy & Safety
- Clipboard link monitoring (off by default).
- Completed-file scanning preference.
- Anonymous diagnostics sharing (off by default).
- No clipboard or diagnostics are collected by the frontend preview.

### Updates
- Auto-check preference.
- Stable and Preview release channels.
- Current frontend version display and a Check Now preview action.

## Persistence and application

- Preferences are stored in browser local storage using key `fuze.preferences.v1`.
- Startup loads the stored values with defaults as a fallback.
- Changes are written automatically when preferences change.
- Theme, accent color and compact row density are applied to the current window.
- Reset All Preferences restores the defaults.

## Native integration boundary

This phase does not register startup tasks, launch minimized, close to a system tray, open native folder pickers, resume real transfers, retry real network requests, enforce bandwidth/connection limits, deliver OS notifications or sounds, monitor the clipboard, scan downloaded files, send diagnostics, or check/install updates.

Those actions require native desktop APIs and services, permission handling, persistence and observable success/error states. UI preferences are configuration values only until the corresponding engine and desktop commands are integrated.

## Manual verification checklist

1. Switch between General, Appearance, Downloads, Network, Notifications, Privacy & Safety and Updates.
2. Change dark/light theme and confirm the full shell updates.
3. Select each accent color and confirm primary buttons, active navigation and focus states update.
4. Toggle Compact download rows and confirm the file list becomes denser.
5. Change the default folder path, refresh the app and confirm it remains saved.
6. Change active download and per-download connection limits; confirm Downloads and Network views show the same values.
7. Set download and upload speed limits, including zero/unlimited.
8. Toggle notification preferences and check disabled nested controls when the master switch is off.
9. Confirm clipboard monitoring and diagnostics are off by default.
10. Change update channel and test Reset All Preferences.
11. Confirm native-only settings are described as pending and do not claim live OS/network actions.
