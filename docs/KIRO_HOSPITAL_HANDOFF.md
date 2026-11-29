# Kiroween hospital and shared UI handoff

Date: 2026-11-28. Scope: the supplied `Last_Wave_Kiro_Implementation_Prompt.md`, its three local PNG references, and the owner's subsequent two-player hospital direction. Hospital grounds and later city scenes remain unbuilt.

## Playing locally

Use Node 22.23.4 or newer and pnpm. Run `pnpm install`, then run these in separate terminals:

```sh
pnpm server
pnpm dev
```

Continue locally through the forest and load or finish Episode 1's blackout. **Continue to Episode 2** loads hospital resources, then offers **Find my partner**. Two browsers/devices can enter the same 4–12 character ward code; a blank code uses public matchmaking. The connection panel can be closed to review the legacy local investigation. Its exit now requires joining the paired chapter. Historical completed local saves still open as before.

Express is the HTTP dependency of the Colyseus process in this repository. It is a separate running process from Vite, with no separate NestJS/PostgreSQL requirement for this chapter. Permanent accounts and database saves are not implemented.

For hosted play, build with `VITE_MULTIPLAYER_URL=wss://<your-server-host>`. Host `server/index.mjs` on a Node host supporting WebSockets and TLS termination. Server configuration: `PORT` (2567), `HOST` (0.0.0.0), and optional exact `ALLOWED_ORIGIN`. `/health` reports process readiness. No public deployment, DNS changes or Git push were performed. The browser includes the SDK; server packages and puzzle authorization stay outside the browser import graph.

`pnpm-workspace.yaml` explicitly disables the optional `msgpackr-extract` native install script; the verified server uses its JavaScript fallback. It does not approve arbitrary dependency scripts.

## Cooperative route

The paired floor is 96 × 28 m at its widest extents, with two 30 × 26 m investigation wings and a shared surge chamber. Patients 017 and 018 start 66 m apart. Solid isolation gates and server collision checks prevent an early meeting. The server withholds the other player's position until both have left isolation and occupy the shared chamber.

Each patient independently:

1. Inspects their blank-name wristband.
2. Reads the procedure-room toe tags; triangle counts indicate the records-lock order.
3. Opens their restricted file using their own three-digit sequence.
4. Reads the facilities load chart and enters fuse numbers in ascending amperage. Ward lights stay isolated.
5. Reviews Camera 04's conflicting transfer record and takes the service authorization.
6. Releases their isolation gate and follows the amber conduit to **Find your partner**.

The power contacts are 16 m apart. Each operator latches their own contact and stays nearby for six continuous server seconds. Leaving, pausing, losing focus, stale heartbeats or disconnecting cancels an incomplete charge. One player cannot operate both contacts. After the surge, either player can use the exit and both receive the same stranger-to-stranger ending.

The chapter includes captioned intercom fragments, preset radio exchanges after reunion, escalating hints, optional synthesized hospital room tone, and a radio carrier cue. It does not include microphone capture, live voice chat or recorded voice acting. Five-to-ten-minute blind playtime is a design target requiring human playtesting, not a measured result.

## World and UI

`PairedHospitalWard.ts` owns medical-prop placement, leaf windows, clinical lighting, decay, barred mortuary viewing windows, isolated doors and the two surge machines. `HospitalHorror.ts` owns original geometric blood pools, a covered operated-on body, toe tag, coffin, skull and jack-o'-lanterns. Rendering reuses the already prepared hospital GLBs/textures and shared character rigs. No new GLB or raster downloads were added. Existing asset manifests and commercial exclusions remain applicable.

`PairedHospitalScene.ts` composes the existing third-person controller, quest/inventory systems, remote animated survivor, radio and puzzles. `pairLayout.ts` owns floor access, walls, solids, station anchors and movement checks used by both client and server. `HospitalRun.ts` owns progression, proximity, puzzle validation, access and paired release. `server/index.mjs` hosts two-seat rooms, message limits, private-code matching and reconnection.

`navigation/navigation.ts` defines one map payload and clearance routing. `sceneMaps.ts` derives outdoor footprints from existing collision layouts. All playable foundation areas, restaurant interiors, beach, local ward and paired ward feed `MapPanel.ts`. The compact radar is north-up; heading comes from the character, independently of the camera. The expanded map supports M/tap, pan, zoom, recenter, arrow keys and native modal focus. Failed paths do not draw through walls. A scene's quest/inventory state determines current destinations after loading.

The old HUD map and objective card are removed from presentation. Mission text/progress remain in the journal, and Play story / Replay intro remain in the shared action row. Controls are a real native modal that suspends gameplay. `modalFamily.ts` and `halloween.css` share the copper/pine frame and local pumpkin stamp across native dialogs. The clue viewer gives wristband/file/recording treatments; Camera 04 has replay, pause and selectable transcript. Casebook review uses the same clue renderer and preserves the underlying journal's focus context. Reduced-motion presentation and narrow-screen scrolling are retained.

## State and recovery

Episode 1 remains version 5 under `last-wave.checkpoint`. The local Episode 2 slot remains version 1 under `last-wave.episode2.checkpoint`. Joining multiplayer starts an independent live investigation and never imports local completion as server authority. Save/load/delete/restart controls cannot overwrite either local slot from the live ward.

Live rooms are in memory. The SDK stores an opaque reconnection token in tab-scoped session storage and can recover the same role/evidence for 120 seconds after an interrupted connection. An expired reconnect does not silently switch a running player into a different ward. Gracefully leaving ends that pair's room. Server restart durability and cross-device account recovery require later persistence work.

## Validation

The full existing automated suite passed 140/140 tests on Node 22.23.4. Six new tests cover isolated routes, movement/proximity authorization, puzzle recovery, hidden identity, simultaneous charging, pause/disconnect and routing across sealed walls. `scripts/verify-hospital-multiplayer.mjs` additionally ran against the real Colyseus server with two SDK clients: separate roles, withheld positions, reconnect preserving evidence, independent investigation, physical reunion, solo-contact rejection, pause cancellation, sustained dual release and shared escape passed with zero movement corrections.

Initial muted Chrome UI checks reached the paired ward through forest → local checkpoint load → Episode 1 ending → Episode 2 → matchmaking. Evidence discovery, casebook reopening, nested map focus, and 390 × 844 evidence overflow passed without runtime exceptions. Captures are under ignored `verification.local/kiro/`. Final production rerun and checks are recorded in TASKS.

Physical devices, Firefox/Safari, deployment across public networks, blind puzzle timing, hardware frame/memory/load budgets, and a before/after performance comparison remain unverified. Browser emulation is not physical-device acceptance.

## Representative code replacements

The old local ward allowed one user to trigger completion:

```ts
openDoor();
quest.handle({ type: 'interaction', targetId: HOSPITAL_TARGETS.exit });
interactions.say('The reader chirps green. The door slides open.');
```

It now directs that player into the paired chapter:

```ts
interactions.say('The exit interlock needs two operators. Choose Find my partner to enter the paired investigation.');
```

The new server owns the actual release. It requires two distinct assigned patients, both at their own station, active and recently connected; the charge resets when those conditions stop holding. `HospitalRun.tick` is the canonical implementation and the real-server runner exercises that boundary.

Previously, the HUD route directly connected the player and destination with an SVG line. It now consumes a clearance-checked route from `MapRouter`; `MapPanel` draws the route polyline in both views. The map remains visible without a destination and the full objective text moves to the casebook.

Previously, a journal entry appended only `title`, `source` and `description`. Episode 2 clue entries now also append a **Review evidence** button, dispatching the clue ID back to the same `ClueViewer`/`CluePanel` used on discovery. Patient 018's evidence is personalized before either renderer receives it.

Suggested commit: `feat: add paired Kiroween hospital and shared navigation UI`.
