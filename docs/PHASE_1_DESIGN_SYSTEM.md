# FUZE Phase 1 — Premium Design System

This phase establishes the shared visual and interaction foundation for the React desktop frontend. It intentionally keeps the current dashboard behavior and official brand assets intact.

## Brand foundations

- Violet: `#7C3AED`
- Cyan: `#22D3EE`
- Dark canvas: `#0B1020`
- Light text: `#F5F7FF`
- Display typeface: Manrope
- UI typeface: DM Sans

The official theme-aware FUZE wordmarks and app icon remain the source of truth. Do not redraw or replace them.

## Design tokens

Import `src/styles/tokens.css` for the shared palette, semantic theme aliases, type scale, spacing scale, radii, motion timings and elevation tokens. Tokens resolve through the existing `--bg`, `--panel`, `--text` and related dark/light theme variables.

## Shared UI primitives

Use the components from `src/components/ui` rather than introducing one-off control markup:

- `Button`: primary, secondary and quiet actions, with optional leading/trailing icons.
- `IconButton`: compact icon-only controls.
- `StatusBadge`: consistent download transfer statuses.
- `SectionHeading`: reusable section title, description and action layout.

These primitives retain the current CSS class hooks where they are used, so this foundation can be adopted incrementally without changing the existing dashboard layout.

## Interaction and accessibility

- Keyboard focus is visible and uses the FUZE cyan/violet focus treatment.
- Buttons have a consistent press state and disabled state.
- Motion uses shared timing/easing tokens.
- The reduced-motion preference disables non-essential transitions and animations.
- Shared primitives default to `type="button"` to avoid accidental form submissions; submit actions opt in explicitly.

## Verification boundary

The current application still uses local demo download state. This phase does not claim to connect the real download engine, Tauri commands or event streams. Backend integration belongs in a later phase once the engine contract is agreed.
