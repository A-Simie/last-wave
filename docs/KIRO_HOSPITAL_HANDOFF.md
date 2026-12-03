# Kiroween hospital and shared UI handoff


## Final continuation evidence - 2026-11-29

- Game: 146/146 tests, typecheck, lint, scoped formatting, diff whitespace, full build and commercial build passed. Shared swept doorway routing is implemented and actual browser records-room traversal recovered the file.
- Live protocol: two real Colyseus clients passed both reciprocal phone clue stages, scoped ICE/signaling/text, reconnect, reunion, pause cancellation, solo-surge rejection, sustained dual release and shared escape with zero movement corrections.
- Voice: muted isolated Chrome with synthetic microphones passed native RTCPeerConnection, live local/remote tracks and inbound RTP, text/evidence, hangup and focus/background cleanup. This is local media verification, not WAN TURN or physical microphone acceptance.
- Backend: canonical separate project is `../last-wave-backend`. Its actual-folder build, typecheck/lint and four tests passed. Standalone startup passed after adding Express as a direct dependency. Game WardApi successfully called the real Nest ICE endpoint; with no TURN configured it correctly returned relayConfigured=false and no relay servers. Readiness correctly returned503 while PostgreSQL was unavailable. Frozen offline install and Compose configuration passed. `.env` files are generated, ignored and linked locally; no secrets are exposed in browser code.
- Complete graphical walkthrough is NOT accepted: it passed entry, casebook/map, records recovery and a captured reciprocal load-chart exchange (`verification.local/kiro/13-phone-chart.png`), then stopped responding after the first phone exchange; later inspection showed connection lost. Exact cause is unresolved, potentially affected by the long-running test environment. The runner now has bounded CDP requests. The interrupted runner8974 and its isolated browser were closed. The attempted procedure/mortuary/corridor camera captures retained the old player camera and are invalid for visual acceptance; do not use them as proof of those rooms.
- Docker Linux engine is stopped; live Postgres migration/revision concurrency, container image build and cross-network TURN remain unverified. No public deployment, physical-device acceptance or blind puzzle timing was performed. No automatic Colyseus restart rehydration is implemented.
- Next concrete action: rerun the production browser walkthrough with bounded CDP calls and a fresh isolated profile, investigating the post-phone close/disconnection before claiming full graphical acceptance; then start Docker locally and verify migration/write/read/conflict behavior. Use the sibling backend README for deployment.


## Current cooperative phone and backend work - 2026-11-29

This section supersedes earlier statements that microphone communication or NestJS are absent. Colyseus/Express remains the real-time game process (`pnpm server`). A separate NestJS project is implemented at `../last-wave-backend` for PostgreSQL checkpoints and private, short-lived TURN credentials. Source was built/tested in staging and copied to that sibling; public deployment is unverified. See its README.md for setup. See [ACTIVE_TAKEOVER_HANDOFF.md](ACTIVE_TAKEOVER_HANDOFF.md) for exact outstanding actions.

Patients investigate their own wristband, procedure toe tags and file before the first physical-phone exchange. Each file holds the opposite ward's load chart. After their fuse task and recording, a second phone exchange supplies the opposite gate code. Server-accepted evidence exchange unlocks those tasks; neither player receives their own required code from their own ward. Both eventually meet as unfamiliar faces in the surge room and sustain separate contacts for six seconds.

`HospitalPhone` owns microphone consent, native WebRTC negotiation, remote audio, text/evidence and media cleanup; `HospitalPhonePanel` owns its modal. `HospitalSession` carries typed phone messages. Server phone presence/proximity gates signaling, text and evidence; it obtains ICE from the private `WardApi` bridge. `WARD_API_URL` and `WARD_API_KEY` stay server-side. Native voice requires HTTPS or localhost and explicit microphone enable. Text fallback does not require microphone access. Host TURN configuration is still needed for reliable cross-network voice.

Nest endpoints: GET `/health/live`, GET `/health/ready`; bearer-protected POST `/internal/voice/ice`, POST/GET `/internal/ward-checkpoints/:roomId`. Checkpoints are revisioned full snapshots. They do not automatically restore live Colyseus rooms after server restart; current reconnect remains in-memory for 120 seconds. No voice/audio/chat recording is persisted.

Current checks: game typecheck/lint passed; full suite passed 146/146. Real two-client WS phone/progression verification previously passed. Native voice verification passed in muted Chrome using synthetic microphones: live tracks and inbound RTP on both receivers, text/evidence, hangup and focus-loss cleanup. Final full gameplay browser acceptance remains pending. Shared swept collision routing now fixes the doorway corner mismatch; final runtime rerun remains outstanding. Do not present the 5-10 minute pacing target or physical-device performance as measured acceptance.


Date: 2026-11-29. Scope: the owner's original implementation brief with its three concept images, since removed from the repository, and the owner's subsequent two-player hospital direction. Hospital grounds and later city scenes remain unbuilt.

## Playing locally

Use Node 22.23.4 or newer and pnpm. Run `pnpm install`, then run these in separate terminals:

```sh
# In ../last-wave-backend, start PostgreSQL/API using its README.
# In the game repository:
pnpm server
pnpm dev
```

Continue locally through the forest and load or finish Episode 1's blackout. **Continue to Episode 2** loads hospital resources, then offers **Find my partner**. Two browsers/devices can enter the same 4–12 character ward code; a blank code uses public matchmaking. The connection panel can be closed to review the legacy local investigation. Its exit now requires joining the paired chapter. Historical completed local saves still open as before.

The Colyseus process serves over `node:http` with no HTTP framework, and runs separately from Vite. An optional backend service can supply private snapshot persistence and ICE credentials through `server/WardApi.mjs`. Accounts are implemented against Supabase Auth with owner-scoped cloud checkpoints (`src/networking/OnlineAccount.ts`) and are unconfigured by default.

For hosted play, build with `VITE_MULTIPLAYER_URL=wss://<your-server-host>`. Host `server/index.mjs` on a Node host supporting WebSockets and TLS termination. Server configuration: `PORT` (2567), `HOST` (0.0.0.0), and optional exact `ALLOWED_ORIGIN`. `/health` reports process readiness. No public deployment, DNS changes or Git push were performed. The browser includes the SDK; server packages and puzzle authorization stay outside the browser import graph.

`pnpm-workspace.yaml` explicitly disables the optional `msgpackr-extract` native install script; the verified server uses its JavaScript fallback. It does not approve arbitrary dependency scripts.

## Cooperative route

The paired floor is 96 × 28 m at its widest extents, with two 30 × 26 m investigation wings and a shared surge chamber. Patients 017 and 018 start 66 m apart. Solid isolation gates and server collision checks prevent an early meeting. The server withholds the other player's position until both have left isolation and occupy the shared chamber.

Each patient independently:

1. Inspects their blank-name wristband.
2. Reads the procedure-room toe tags; triangle counts indicate the records-lock order.
3. Opens their restricted file using their own three-digit sequence.
4. Meets their partner over the wall phone and exchanges the opposite ward load chart, then enters fuse numbers in ascending amperage. Ward lights stay isolated.
5. Reviews Camera 04's conflicting transfer record and takes the service authorization.
6. Returns to the phone to exchange the opposite gate authorization, releases their isolation gate and follows the amber conduit to **Find your partner**.

The power contacts are 16 m apart. Each operator latches their own contact and stays nearby for six continuous server seconds. Leaving, pausing, losing focus, stale heartbeats or disconnecting cancels an incomplete charge. One player cannot operate both contacts. After the surge, either player can use the exit and both receive the same stranger-to-stranger ending.

The chapter includes captioned intercom fragments, preset radio exchanges after reunion, escalating hints, optional synthesized hospital room tone, and a radio carrier cue. Microphone voice and text fallback are now implemented as described above; recorded voice acting is not included. Five-to-ten-minute blind playtime is a design target requiring human playtesting, not a measured result.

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
