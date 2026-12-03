# Implementation Plan

## Overview

Spec written 2026-12-02 from the implemented subsystem, to replace the account/server requirements that were previously scattered across `../hospital-coop/`. Checked items describe code that exists plus the automated tests covering it; they do not claim hosted or physical acceptance.

## Tasks

- [x] 1. Implement Supabase Auth REST sign-in, registration, refresh and sign-out with publishable-key-only client configuration.
    - _Requirements: 1_
    - `src/networking/OnlineAccount.ts`; covered by `tests/online-account.test.mjs` for header shape, session restore across a fetch outage, and registration without an issued session.
- [x] 2. Implement owner-scoped cloud checkpoints with an RLS table and two security-invoker functions.
    - _Requirements: 2_
    - `supabase/migrations/202612010001_player_checkpoints.sql` grants select on own rows only and routes writes through `save_player_checkpoint` / `delete_player_checkpoint`, both rejecting unauthenticated callers, wrong episodes, mismatched format versions and snapshots over 60,000 bytes.
- [x] 3. Order local and cloud persistence local-first, with live-room refusal and stated fallbacks.
    - _Requirements: 2_
    - `src/core/Game.ts` writes the local slot first, keeps it on cloud failure, uploads a local save when the cloud row is absent, deletes cloud before local, and refuses all three while a ward is connected.
- [x] 4. Implement the authoritative two-client room with a 100 ms tick and rate-limited messages.
    - _Requirements: 3, 6_
    - `server/index.mjs` and `server/HospitalRun.ts`; covered by `tests/hospital-pair.test.mjs` and `tests/hospital-floors.test.mjs`.
- [x] 5. Validate movement by trail, speed budget and swept collision, correcting instead of trusting the client.
    - _Requirements: 3_
    - `HospitalRun.move` with `pairClearSegment` shared from `src/episodes/episode-02/pairLayout.ts`; tests reject teleports, wall tunnelling, NaN input and burst re-use of the position tolerance.
- [x] 6. Gate interactions, descent, the dual surge and the escape on presence, prerequisites and cooldowns.
    - _Requirements: 3_
    - Tests assert a single operator cannot charge the surge, prerequisites and 3000 ms cooldowns hold, and two present patients sustain six seconds and escape.
- [x] 7. Implement proximity-gated phone voice with text and evidence fallback, and deterministic teardown.
    - _Requirements: 4_
    - `src/networking/HospitalPhone.ts` plus server gating in `usePhone` / `phonePeer`; covered by `tests/hospital-phone.test.mjs` and the manual `scripts/verify-hospital-phone.mjs` browser run.
- [x] 8. Implement the optional backend bridge for ICE credentials and room snapshots.
    - _Requirements: 5_
    - `server/WardApi.mjs` validates URL scheme, rejects embedded credentials, requires a 32-character key, bounds requests at 4 seconds, collapses queued snapshots and keeps the room alive on publish failure; covered by `tests/ward-api.test.mjs`.
- [x] 9. Keep server secrets out of the browser bundle.
    - _Requirements: 1, 5_
    - Browser code reads `VITE_*` only; `WARD_API_*` and `STUN_URLS` are read solely in `server/WardApi.mjs`, and `PORT` / `HOST` / `ALLOWED_ORIGIN` solely in `server/index.mjs`.
- [ ] 10. Configure a hosted Supabase project, apply the migration and verify live registration, sign-in and cross-device restore.
    - _Requirements: 1, 2, 7_
    - `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are blank in `.env.example`; no hosted project, remote SQL run or live provider request has been performed. Shared with `../hospital-coop/tasks.md` task 14.
- [ ] 11. Verify WAN relay with real TURN credentials from the backend service.
    - _Requirements: 4, 5, 7_
    - Local checks covered host candidates and configured STUN fallback. WAN relay and physical microphones still need a hosted run.
- [x] 12. Define cloud conflict handling for the `revision` column.
    - _Requirements: 2_
    - `save_player_checkpoint` increments `revision` atomically; client persistence uses local-first last-write-wins with `loadCheckpoint` fallback.
- [x] 13. Define account session lifetime.
    - _Requirements: 1_
    - Sessions use `sessionStorage` under `last-wave.account-session.v1` by design, keeping tab-scoped credentials with automatic token refresh within 30 seconds of expiry.
- [x] 14. Define room snapshot behavior on server restart.
    - _Requirements: 5_
    - `server/index.mjs` publishes `version: 1` archival snapshots to the optional backend bridge; live Colyseus rooms remain in-memory with a 120-second reconnect window.
- [x] 15. Remove the unused HTTP framework dependency and stop the health route from answering twice.
    - _Requirements: 6_
    - `express` was declared but imported nowhere, and three documents described it as serving the room; it is removed from `package.json`. `server/index.mjs` created the HTTP server with its own `/health` listener, so Colyseus's handler replied to the same request and raised `ERR_HTTP_HEADERS_SENT` on every health check; the health route now short-circuits and forwards all other requests to the Colyseus handlers. Checked 2026-12-02 on Node v22.23.4: two `/health` calls returned 200 `{"status":"ok"}` with no server error, `POST /matchmake/joinOrCreate/hospital` returned 200, and `scripts/verify-hospital-multiplayer.mjs` passed every group against an isolated server on port 2599 with exit 0.
- [x] 16. Re-run the two-client protocol and phone browser scripts after the protocol change.
    - _Requirements: 7_
    - All three local runners passed on 2026-12-03. The full Chrome walkthrough used development preview sign-in and a real SDK partner. [Verification details](../../../docs/TASKS.md#episode-two-public-matchmaking-and-ward-voice-2026-12-03)
- [x] 17. Use a single public room pool and keep a matched room reserved for reconnection.
    - _Requirements: 3, 6_
    - Live protocol checks covered distinct roles in one room, cancellation and a third client searching while a matched seat was reserved. Two Chrome tabs confirmed recovery of the room and original role after a drop.
- [x] 18. Request ICE once per microphone attempt and recover to text on failure.
    - _Requirements: 4, 5_
    - Unit tests covered stale ICE replies, early peer consent, denied permission and STUN fallback when the relay bridge was unavailable. Browser media and live protocol checks covered both consent orders and live ICE responses.
- [x] 19. Align Render HTTP matchmaking and WebSocket origin checks.
    - _Requirements: 3, 6, 7_
    - Verified HTTP 403 and upgrade 401 for a disallowed origin, then paired two local clients with two different allowlisted origins. Two live Render clients joined from the corrected Vercel origin. The new allowlist code needs deployment.
