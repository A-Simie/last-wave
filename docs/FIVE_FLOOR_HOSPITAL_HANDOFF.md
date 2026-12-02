# Five-floor cooperative hospital

Status (2026-12-02): Episode Two now begins on physical floor 5, descends through 4, 3 and 2, and ends at the ground/bottom floor 1 for the first reunion and dual-circuit surge. Internal zero-based progress and checkpoint contracts stay stable. The prior five-floor production walkthrough verified the old upward route; the corrected descent still needs browser acceptance.

## Player flow

Both players complete the same Episode One opening and wave. The blackout offers a ward code/public pairing directly; no solo hospital is constructed. Patient017 wakes in the left wing and018 in the right wing of physical floor5. Each floor has six main clinical rooms and six annex rooms per wing, including a barred mortuary vignette. There are120 wing rooms across five floors; sealed/scenic rooms are not represented as all walkable puzzle rooms.

Each floor requires finding the procedure tags, opening the restricted file, exchanging the opposite ward load register over the physical phones, restoring security, finding the transfer record, exchanging release authorizations and unlocking personal stair access. A player cannot leave their partner without delivering the required strip. Evidence locations and numeric sequences vary by floor. Earlier records remain in the casebook. Maps show rooms and search tasks; undiscovered tags/files/recordings do not receive an exact target waypoint.

The streamed story order is Admissions, Quarantine, Cardiology, Observation and Final Isolation, displayed on physical floors5, 4, 3, 2 and1 respectively. Department stories, room numbers, material tints and additional scary dressing change by floor. All retain the dark hospital, blood, covered bodies, skulls, coffins, pumpkins, webs, candles and independently faulty fixtures. Reduced-motion mode keeps lighting steady. Ground floor1 alone opens the shared surge chamber. Two unfamiliar survivors must hold separate contacts for six unpaused server seconds, then leave together.

## Ownership and contracts

- `hospitalFloors.ts`: department stories, floor count, per-role/floor puzzle codes and opposite-ward packets.
- `pairLayout.ts`: twelve-room wing geometry, per-floor clue anchors, stair station and shared capsule/swept movement checks.
- `HospitalRun.ts`: authoritative zero-based progress stage, prerequisites, same-floor phone membership, one-floor downward transition, bottom-floor reveal/surge/escape. The client maps stage0 to physical floor5 and the final stage to floor1. `server/index.mjs` keeps two-player rooms and supports server-only HOSPITAL_FLOOR_COUNT for bounded test fixtures; production defaults5.
- `PairedHospitalScene.ts`: persistent player/controller/session, per-floor evidence/mission, floor-world replacement and1.1s stair curtain. Only one floor world exists per client. Floors stream at local world coordinates; this is an explicit stair transition, not continuous simulation of all five stacked meshes.
- `PairedHospitalWard.ts`/`HospitalHorror.ts`: rendering and original procedural horror. `HospitalDisplays.ts`: transferred vitals/CCTV/window canvases. `HospitalRuntime.ts`: game interface. Removed obsolete HospitalScene.ts and HospitalWard.ts renderers; legacy save validators remain to preserve stored bytes.
- `HospitalSession.ts`: frame-sampled movement trail batched at10Hz; server validates every segment and total distance. This preserves doorway turns without weakening speed/wall checks. Actions flush pending motion first. Incompatible old server snapshots give an explicit restart message.

The existing separate Nest service stores JSON snapshots including patient.floor. Local checkpoint versions are unchanged. Live reconnect remains120s in memory; no automatic room restoration after process restart is claimed. Voice requires explicit microphone consent and secure context; TURN across networks still needs hosted setup.

## Testing locally

Restart the game server after this protocol change. Use Node22.23.4+ and pnpm:

```sh
pnpm server
pnpm dev
```

Open two separate browser sessions, follow the same story or load each session's own blackout checkpoint, and choose the same ward code. VITE_MULTIPLAYER_URL may stay blank locally to use the page hostname and port2567. For LAN testing expose Vite with `pnpm exec vite --host 0.0.0.0`; allow the game-server port locally. LAN HTTP can test text/gameplay; microphone voice needs HTTPS or localhost. To test without Nest leave WARD_API_URL and WARD_API_KEY blank in the game.env. With Nest, use the sibling backend README; never prefix internal keys with VITE_.

## Verification checkpoint

- Full repository suite **158/158 passed** on Node 22.23.4; typecheck, lint, full frozen production build and commercial build passed.
- Muted isolated Chrome production walkthrough passed the normal episode handoff, pairing, casebook/map, portrait evidence view, all five floors, reciprocal phone clues on every floor, each authorized stair transition, final dual-contact release and shared escape. Browser exceptions: **0**. One floor-world child remained active; floor render-count spread stayed below the runner's 80-component tolerance.
- Final isolated desktop sample: **538 draw calls, 1,459 render components, 16.6 ms** at 1440×1000. First-ward and floor-five evidence captures were visually reviewed. This is not target-device performance acceptance.
- Real two-client WebSocket protocol and synthetic-microphone RTP/cleanup checks passed in earlier evidence. Hosted TURN, real microphones/devices and PostgreSQL/container deployment remain unverified.
- Shift harness passed with the stock controller, Ammo physics and actual rig animation. Old settings (14/2) measured **0.79 m/s walk / 2.07 m/s Shift**; shared settings (20/4.5) measured **1.34 m/s walk / 7.74 m/s Shift**, and entered the `sprint` pose. Mean frame time was **16.66 ms**. The shared Shift sample is below the server's 9 m/s budget. Headless Chrome could not acquire native pointer lock, so the harness emulated pointer-lock eligibility and injected CDP keyboard events. This does not certify physical input or gameplay movement corrections.
- Episode One beach performance remains open. Historical tuned headless results vary from 78.8–100.6 ms mean and 1,781–1,801 draw calls for the full crowd. Physical-device performance is not accepted.

## Representative changes

Before: blackout called `createHospitalScene(...)`, followed by matchmaking and a second ward. After: blackout opens pairing; successful assignment constructs only `createPairedHospitalScene(...)`.

Before: one fixed floor and fixed role sequences. After: server patient.floor advances only through authorized stairs, with five department definitions and per-floor evidence; the client destroys the previous world before enabling the next.

Before: the server checked one straight line per100ms movement update against square-inflated walls. After: client batches the sampled path, and server checks the full path against capsule clearance and the shared distance budget.

Next acceptance: continue Episode One beach profiling on representative hardware; current headless measurements are far below smooth-play budgets. Follow with physical-device and browser compatibility acceptance. Hosted TURN and PostgreSQL/container deployment limits remain explicit.
