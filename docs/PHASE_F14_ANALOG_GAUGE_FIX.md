# Phase F14 — Analog Gauge Needle Geometry

## Fix

The Overview and Download Details speedometers now use one shared SVG-coordinate helper for needle placement.

The helper returns the needle tip in the active SVG viewBox:
- Progress 0.0 points to the left endpoint.
- Progress 0.5 points vertically upward.
- Progress 1.0 points to the right endpoint.

This removes dependence on CSS transform-origin, CSS pixel dimensions, and rotation behavior applied to SVG groups. The Download Details gauge retains a spring animation by animating the line endpoint.

## Automated coverage

The speed-gauge tests cover:
- Speed and progress clamping.
- Needle alignment at left, top, and right.
- Invalid progress values.
- Tick placement around the upper semicircle.

## Manual smoke test

Run the desktop preview and inspect both Overview and Download Details:
1. Confirm the needle pivot stays exactly on the center cap.
2. Confirm the needle points left at 0%, up at 50%, and right at 100%.
3. Resize the window and confirm the needle remains attached to the hub.
4. Switch between dark and light themes.
5. Confirm the digital speed readout remains separate from the needle and scale labels.

The frontend currently displays preview/sample transfer data. Live speed values will be supplied by the native transfer engine after its integration.
