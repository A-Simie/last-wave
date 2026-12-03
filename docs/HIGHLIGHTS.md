# Where the engineering is

A reader with twenty minutes should start here. Each item names the file to open and what to look for, so nothing below has to be taken on trust.

## 1. The server never trusts the client

`server/HospitalRun.ts`, `move()`. A movement update carries a trail of 1 to 32 points. The server checks that the final point matches the claimed position, that every point sits between 0.9 m and 3.5 m of height, that cumulative horizontal travel fits a replenishing budget capped at 1.5 m, and that every segment passes a swept capsule test with 0.35 m clearance plus a floor-footprint sample every 0.1 m. A failed update returns a `correction` carrying the last authoritative position.

Interactions require presence, not a click: online, active, seen within 1500 ms, and within 2.7 m of that action's station anchor. Wrong codes cost a 3000 ms cooldown, stair descent needs partner authorisation, and the surge charges only while both players are armed and at their machines.

`tests/hospital-pair.test.mjs` asserts the rejections: teleports, wall tunnelling, NaN input, burst re-use of the position tolerance, distant actions, and a single operator trying to hold the dual circuit alone.

## 2. One geometry definition, shared by both sides

`src/episodes/episode-02/pairLayout.ts` exports `insidePairFloor` and `pairClearSegment`. The browser builds its collision from them and `server/HospitalRun.ts` validates against the same functions, so client and server cannot drift. The client's interaction radii (2.6 m, 2.4 m) sit deliberately inside the server's 2.7 m gate, so a legitimate action is never rejected by rounding.

## 3. Voice that fails closed

`src/networking/HospitalPhone.ts`. Opening a phone requests no microphone. Voice starts only on an explicit request and degrades to text with a stated reason when the context is insecure, permission is denied, ICE is malformed, negotiation throws, the peer drops, or 30 seconds elapse. Both ends validate signalling independently (`readPhoneSignal` client-side, `readSignal` in `server/index.mjs`), bounding SDP at 32,768 and ICE candidates at 4,096 characters. Losing focus or hiding the page hangs up, stops every track and closes the audio context.

Evidence: [`docs/evidence/hospital-phone-webrtc-results.json`](evidence/hospital-phone-webrtc-results.json) records headless Chrome 158 with `actualNativeWebRtc: true`, both roles connected with inbound RTP, and every track `ended` plus every audio context `closed` after both hangup and focus loss.

## 4. Saves that refuse to lose data

`src/systems/SaveSystem.ts`. Checkpoints are version 5; versions 1 through 4 migrate **in memory only**, and storage is untouched until the player explicitly saves. Older positions are re-validated against current geometry, so a save that predates a new building relocates to clear ground instead of trapping the player. Unsupported versions and foreign scene ids resolve to `incompatible` rather than a crash.

`src/core/Game.ts` orders cloud persistence local-first: the local slot is written before any network call, a cloud failure says so and keeps the local copy, a missing cloud row uploads the local save, and deletes remove the cloud row before the local one. While a live cooperative room is connected, save, load and delete all refuse and state that the local checkpoint is unchanged.

## 5. Ownership enforced in the database, not the client

`supabase/migrations/202612010001_player_checkpoints.sql`. Row-level security grants a signed-in user read access to their own rows only. Writes exist solely as two functions that derive the row from `auth.uid()` and take no user id, with `search_path` pinned empty, a format-version check matching the client's, and a 60,000-byte snapshot cap.

## 6. Licensing treated as an engineering constraint

`vite.config.ts` carries a build plugin that removes non-commercial models from the output under `VITE_ASSET_POLICY=commercial`, validating each filename against an allow-list pattern before unlinking anything. `tests/new-assets.test.mjs` hash-checks prepared assets, and models under no-derivatives licences ship byte-identical to their download. [`docs/ASSET_LICENSES.md`](ASSET_LICENSES.md) records source, author and licence per asset.

## 7. Designed so the rules can be tested

Geometry and placement live in modules with no engine imports (`pairLayout.ts`, `hospitalLayout.ts`, `beachLayout.ts`, `hospitalDressing.ts`), which is what lets the domain suite run under Node's type stripping with no browser and no mocks.

That choice pays: `tests/hospital-dressing.test.mjs` checks every decorative pumpkin against the ward's solid boxes, and on its first run it rejected three placements, one newly added and two that had shipped, where a pumpkin intersected a partition, a chair and an archive unit.

## 8. Failure paths are first-class

Autoplay blocked still advances the intro visually. Focus or tab loss pauses media, gameplay and rendering, then resumes the same state including an open menu. Reduced motion holds cameras and lighting steady. A failed beach handoff keeps paid admission and offers retry or back. Storage that is missing, damaged or full reports the specific condition and keeps both the running game and any existing checkpoint.

## 9. Streaming instead of brute force

One hospital floor is built at local coordinates, never all 120 rooms. Street and beach characters animate only inside a 48 m range, and static dressing batches. The hospital sample measured 568 draw calls at 16.7 ms with 1,947 render components; beach work took an active sample from 48.14 ms mean to 30.94 ms by removing a per-frame allocation and a square-root proximity check. Both figures are headless on one machine, not device acceptance.

## 10. The baseline, measured

169 tests across 23 files. Zero `any`, `@ts-ignore`, `@ts-expect-error` or `eslint-disable` in the codebase. Zero `TODO`, `FIXME` or `HACK` markers. Strict TypeScript with `noUnusedLocals`, `noUnusedParameters` and `erasableSyntaxOnly`. Every `console` call is a user-facing error path, not debug output.

## What is not finished

Deliberately stated, because the rest of this document is only worth reading if the limits are too: no public deployment or hosted Supabase project is configured; the corrected floor-5-to-ground-floor-1 route has automated domain coverage but no browser acceptance run yet; WAN relay, physical-device performance and database recovery are unverified. Open items live in [`.kiro/specs/*/tasks.md`](../.kiro/) and [`docs/TASKS.md`](TASKS.md).
