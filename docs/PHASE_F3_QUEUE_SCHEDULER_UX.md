# Phase F3 — Queue and Scheduler UX

## Scope

Phase F3 completes the queue organization and schedule-planning experience in the frontend. Queue and scheduler actions remain preview configuration; the native engine must enforce them later.

## Delivered

### Queue ordering and priority
- Adds native HTML drag-and-drop reordering within the selected queue.
- Keeps visible Move up / Move down controls as keyboard- and touch-friendly alternatives.
- Shows the current rank for each item and inserts a dragged item at the target row.
- Adds a queue-level priority policy: Urgent, High, Normal or Low.
- Adds an optional per-queue bandwidth cap in MB/s; zero means unlimited.
- Retains per-queue connection limits and enabled/paused controls.
- Adds a clearer failed-download state in queue rows.

### Weekly schedule timeline
- Adds a weekly 24-hour timeline with weekday rows and clickable schedule blocks.
- Shows recurring enabled windows against the device/browser timezone.
- Visualizes overnight rules as a continuation into the following day.
- Allows a timeline block to be selected to edit the source rule.
- Adds a Timeline / List view switch.

### Schedule editor and validation
- Keeps create/edit/delete and weekday selection.
- Adds a bandwidth slider and common speed-cap presets, alongside the numeric field.
- Shows a live summary of selected days, time window and overnight behaviour.
- Rejects blank names, empty day selections, identical start/end times, duplicate rule names and invalid bandwidth values.
- Detects overlapping enabled schedules targeting the same queue and highlights affected rules; overlap is a warning, not an automatic blocker.
- Displays the device timezone.
- Persists scheduler rules in browser local storage under `fuze.scheduler.rules.v1`.

## Manual verification

1. Open Queues and select a queue containing multiple downloads.
2. Drag a row above another row; confirm its position and priority rank update.
3. Use Move up / Move down to verify the accessible alternative produces the same order.
4. Move a file into another queue and confirm it disappears from the old group and appears in the new group.
5. Change queue priority between Urgent, High, Normal and Low.
6. Set a queue bandwidth cap, then set it to zero and confirm the UI describes it as unlimited.
7. Change a queue connection limit and pause/enable the queue.
8. Open Scheduler and confirm the weekly timeline is the default view.
9. Confirm weekday and weekend starter windows appear on the correct day/time rows.
10. Click a timeline block; confirm the editor opens the matching rule.
11. Create an overnight schedule (for example, 22:00 to 06:00) and confirm the timeline shows a continuation on the next day.
12. Switch to List view; edit, disable, enable and delete a rule.
13. Change bandwidth using the number field, slider and preset buttons; confirm values stay in sync.
14. Create two enabled rules for the same queue with overlapping times; confirm the affected rules are highlighted.
15. Try duplicate names, blank names, no selected days and identical start/end times; confirm validation prevents saving.
16. Reload the app; confirm schedule rules persist from local storage.
17. Check mobile layout and confirm the arrow controls work when drag-and-drop is unavailable.
18. Switch between Queue and Scheduler views; confirm rules remain visible and local preview settings stay available.

## Data and integration boundary

Queue ordering, queue priority, bandwidth caps, connection limits and queue enabled state are local UI configuration. The HTML drag-and-drop action only changes the visible queue order. No actual transfer is moved or prioritized.

Scheduler rules are stored in browser local storage, but they do not execute. There is no background timer, OS task, wake handler, or native queue control. The timeline is a visualization of configured rules, not a live activation indicator. Real enforcement requires typed Tauri commands/events, native schedule persistence, timezone and DST handling, next-run evaluation, and safe transfer start/pause and bandwidth controls.
