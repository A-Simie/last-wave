# Cinematic visibility fix - 2026-11-29

The shared Halloween modal decorator was marking `.cutscene-panel` as a themed menu. Its higher-specificity opaque background, padding, border, size limits and paragraph color covered the 3D view and made cream speech bubbles unreadable. The global dialog backdrop also blurred/dimmed cinematics.

## Exact changes

`src/ui/modalFamily.ts` previously selected:
```ts
'dialog:not([data-modal-family])'
```
It now selects:
```ts
'dialog:not(.cutscene-panel):not([data-modal-family])'
```
Cinematic transparency, full viewport bounds, projected speech and native controls remain owned by CutscenePanel/game.css. Menu decoration and keyboard handlers continue on ordinary dialogs.

`src/ui/halloween.css` previously used:
```css
dialog::backdrop {
```
It now uses:
```css
dialog[data-modal-family]::backdrop {
```
The themed backdrop therefore applies only to decorated menus; the original cinematic transparent backdrop and dark speech text apply again.

## Verification

Typecheck, lint and production build passed. `scripts/verify-cinematic-overlay.mjs` passed nine real-component browser cases (dialogue, broadcast and automatic-wave modes at1440x900,390x844,844x390), checking transparent background/backdrop, no blur/stamp/border/padding, full viewport dimensions and dark speech text. Ordinary journal styling and black loading transitions also passed. Captures/results are under ignored `verification.local/cinematic-overlay/`. Test browser is isolated and muted, closes automatically, and uses a temporary profile outside the project. The first harness attempt did not finish loading; retry passed without browser exceptions. Full scene/physical-device acceptance is distinct from this focused UI regression check.

Actual game smoke: `VERIFY_GAME=1 node scripts/verify-cinematic-overlay.mjs` passed forest entry, Continue locally, Play story, broadcast and first friend dialogue. Actual game screenshots are `actual-game-broadcast.png` and `actual-game-dialogue.png` in the evidence folder. First smoke attempt clicked Play story before forest handoff completion; the runner now waits for the visible HUD and completed handoff. No further runtime exceptions reported. The isolated browser closed; temporary Vite5186 server was stopped after checks. Existing multiplayer/database/TURN limits are unchanged.
