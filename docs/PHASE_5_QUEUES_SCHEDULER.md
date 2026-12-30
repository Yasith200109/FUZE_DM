# FUZE Phase 5 — Queues and Scheduler

Phase 5 adds two connected organization workspaces using the Phase 1 design system and the Phase 2–4 local preview download library.

## Queue Manager

- Three starter groups: Priority Queue, Standard Queue and Media Queue.
- Create custom queues with a name and a selected maximum-connections value.
- Configure connection limits for each queue (1, 2, 4, 8 or 16).
- Enable or pause a queue in the UI.
- Move each visible download between queue groups.
- Reorder items within a queue using priority up/down controls.
- Queue counts and assigned-download summaries update from the local download list.
- Queue definitions are shared with the Scheduler workspace, so custom queues appear as scheduler targets.
- Queue and scheduler components stay mounted while navigating between workspace pages; their local preview settings are retained during the current app session.

## Scheduler

- Starter weekly rules for weekday and weekend windows.
- Create, edit, enable/disable and delete schedule rules.
- Select one or multiple weekdays, or all seven.
- Configure start and end times, including windows that cross midnight.
- Select a target queue from the shared queue list.
- Set an optional bandwidth cap in MB/s; zero represents unlimited.
- Choose the action associated with the start of a window: start or pause the selected queue.
- Summary cards show configured rules, enabled rules and rules with a bandwidth policy.
- Validation prevents empty rule names, empty day selections and identical start/end times.

## Data and integration boundary

This phase is a frontend interaction preview only. Queue assignment, priority order, connection limits and enabled/paused state are stored in React state. They do not change real transfer priority, open or close network connections, or enforce speed limits.

Scheduler rules are not persisted to disk and do not execute. No background timer, operating-system task, sleep/wake handler or native scheduler is active. The time windows describe intended policies; they are not proof of current schedule activation.

The native-engine integration should define typed commands/events for queue CRUD, transfer assignment/order, connection policies, schedule persistence, next-run evaluation, time-zone handling, and safe start/pause actions. The backend must own enforcement and provide observable status back to the UI.

## Manual verification checklist

1. Queue groups appear with correct download counts.
2. Create a custom queue; it appears in the queue list and as a Scheduler target.
3. Change a queue's connection limit and enable/pause state.
4. Move a download to another queue and confirm counts update.
5. Move an item up/down and confirm queue ordering changes.
6. Switch between Queue Manager and Scheduler and confirm preview state is retained.
7. Open the schedule editor and create a weekday or weekend rule.
8. Edit an existing rule, toggle enabled state and delete a rule.
9. Validate that blank names, no selected days and identical start/end times are rejected.
10. Change a rule's target queue to a custom queue; set a bandwidth cap or unlimited; choose start or pause.
11. Confirm UI labels and documentation do not imply that transfers are being controlled by a live scheduler.
