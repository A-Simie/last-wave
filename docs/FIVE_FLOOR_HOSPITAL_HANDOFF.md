# Five-floor cooperative hospital

Status: implementation complete; final graphical acceptance and Episode One performance verification in progress. User chose five floors, twelve rooms per wing per floor, with first reunion at the final circuit door.

## Player flow

Both players complete the same Episode One opening and wave. The blackout offers a ward code/public pairing directly; no solo hospital is constructed. Patient017 wakes in the left wing and018 in the right wing of floor1. Each floor has six main clinical rooms and six annex rooms per wing, including a barred mortuary vignette. There are120 wing rooms across five floors; sealed/scenic rooms are not represented as all walkable puzzle rooms.

Each floor requires finding the procedure tags, opening the restricted file, exchanging the opposite ward load register over the physical phones, restoring security, finding the transfer record, exchanging release authorizations and unlocking personal stair access. A player cannot leave their partner without delivering the required strip. Evidence locations and numeric sequences vary by floor. Earlier records remain in the casebook. Maps show rooms and search tasks; undiscovered tags/files/recordings do not receive an exact target waypoint.

Floors are Admissions, Quarantine, Cardiology, Observation and Final Isolation. Department stories, room numbers, material tints and additional scary dressing change by floor. All retain the dark hospital, blood, covered bodies, skulls, coffins, pumpkins, webs, candles and independently faulty fixtures. Reduced-motion mode keeps lighting steady. The top floor alone opens the shared surge chamber. Two unfamiliar survivors must hold separate contacts for six unpaused server seconds, then leave together.

## Ownership and contracts

- `hospitalFloors.ts`: department stories, floor count, per-role/floor puzzle codes and opposite-ward packets.
- `pairLayout.ts`: twelve-room wing geometry, per-floor clue anchors, stair station and shared capsule/swept movement checks.
- `HospitalRun.ts`: authoritative patient floor, prerequisites, same-floor phone membership, one-floor stair advancement, final-floor reveal/surge/escape. `server/index.mjs` keeps two-player rooms and supports server-only HOSPITAL_FLOOR_COUNT for bounded test fixtures; production defaults5.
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

- Earlier unified single-floor base:149/149 tests and complete actual UI+SDK partner escape passed with no runtime exceptions.
- Five-floor authority: focused domain suite passed all stairs/phone/prerequisite/final-release checks. Real two-client WebSocket run completed all five floors, both exchanges per floor, reconnect, pause cancellation and shared escape with zero movement corrections.
- Fullsuite151/151 passed before the final doorway movement refinement. Browser discovered a real corner issue: coarse network snapshots lose turns and inflated square clearance rejects capsule-rounded corners. Fixed with frame-sampled trails and rounded clearance; regression and final browser rerun pending.
- Native voice media and hangup/focus cleanup previously passed synthetic-microphone Chrome checks; voice component unchanged. Public TURN, real hardware and PostgreSQL/container deployment remain unverified.
- Full final checks, screenshot inspection and Episode One performance-agent evidence must be recorded before calling the whole build accepted.

## Representative changes

Before: blackout called `createHospitalScene(...)`, followed by matchmaking and a second ward. After: blackout opens pairing; successful assignment constructs only `createPairedHospitalScene(...)`.

Before: one fixed floor and fixed role sequences. After: server patient.floor advances only through authorized stairs, with five department definitions and per-floor evidence; the client destroys the previous world before enabling the next.

Before: the server checked one straight line per100ms movement update against square-inflated walls. After: client batches the sampled path, and server checks the full path against capsule clearance and the shared distance budget.

Next acceptance: finish the muted frozen-build five-floor walkthrough, record one-world/render resource bounds, integrate Episode One performance agent changes, verify native Shift metrics, run final lint/typecheck/tests/full-commercial builds, update this document and ACTIVE_TAKEOVER_HANDOFF.md.
