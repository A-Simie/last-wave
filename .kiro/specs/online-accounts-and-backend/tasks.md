# Online Accounts, Cooperative Room and Backend Bridge Tasks

Spec written 2026-12-02 from the implemented subsystem, to replace the account/server requirements that were previously scattered across `../hospital-coop/`. Checked items describe code that exists plus the automated tests covering it; they do not claim hosted or physical acceptance.

- [x] 1. Implement Supabase Auth REST sign-in, registration, refresh and sign-out with publishable-key-only client configuration.
    - Requirements: R1. `src/networking/OnlineAccount.ts`; covered by `tests/online-account.test.mjs` for header shape, session restore across a fetch outage, and registration without an issued session.
- [x] 2. Implement owner-scoped cloud checkpoints with an RLS table and two security-invoker functions.
    - Requirements: R2. `supabase/migrations/202612010001_player_checkpoints.sql` grants select on own rows only and routes writes through `save_player_checkpoint` / `delete_player_checkpoint`, both rejecting unauthenticated callers, wrong episodes, mismatched format versions and snapshots over 60,000 bytes.
- [x] 3. Order local and cloud persistence local-first, with live-room refusal and stated fallbacks.
    - Requirements: R2. `src/core/Game.ts` writes the local slot first, keeps it on cloud failure, uploads a local save when the cloud row is absent, deletes cloud before local, and refuses all three while a ward is connected.
- [x] 4. Implement the authoritative two-client room with ward-code matching, a 100 ms tick and rate-limited messages.
    - Requirements: R3, R6. `server/index.mjs` and `server/HospitalRun.ts`; covered by `tests/hospital-pair.test.mjs` and `tests/hospital-floors.test.mjs`.
- [x] 5. Validate movement by trail, speed budget and swept collision, correcting instead of trusting the client.
    - Requirements: R3. `HospitalRun.move` with `pairClearSegment` shared from `src/episodes/episode-02/pairLayout.ts`; tests reject teleports, wall tunnelling, NaN input and burst re-use of the position tolerance.
- [x] 6. Gate interactions, descent, the dual surge and the escape on presence, prerequisites and cooldowns.
    - Requirements: R3. Tests assert a single operator cannot charge the surge, prerequisites and 3000 ms cooldowns hold, and two present patients sustain six seconds and escape.
- [x] 7. Implement proximity-gated phone voice with text and evidence fallback, and deterministic teardown.
    - Requirements: R4. `src/networking/HospitalPhone.ts` plus server gating in `usePhone` / `phonePeer`; covered by `tests/hospital-phone.test.mjs` and the manual `scripts/verify-hospital-phone.mjs` browser run.
- [x] 8. Implement the optional backend bridge for ICE credentials and room snapshots.
    - Requirements: R5. `server/WardApi.mjs` validates URL scheme, rejects embedded credentials, requires a 32-character key, bounds requests at 4 seconds, collapses queued snapshots and keeps the room alive on publish failure; covered by `tests/ward-api.test.mjs`.
- [x] 9. Keep server secrets out of the browser bundle.
    - Requirements: R1, R5. Browser code reads `VITE_*` only; `WARD_API_*` and `STUN_URLS` are read solely in `server/WardApi.mjs`, and `PORT` / `HOST` / `ALLOWED_ORIGIN` solely in `server/index.mjs`.
- [ ] 10. Configure a hosted Supabase project, apply the migration and verify live registration, sign-in and cross-device restore.
    - Requirements: R1, R2, R7. `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are blank in `.env.example`; no hosted project, remote SQL run or live provider request has been performed. Shared with `../hospital-coop/tasks.md` task 14.
- [ ] 11. Verify WAN relay with real TURN credentials from the backend service.
    - Requirements: R4, R5, R7. Only STUN fallback and the unconfigured path have been exercised; `relayConfigured` currently only changes failure wording.
- [ ] 12. Decide and implement cloud conflict handling for the unread `revision` column.
    - Requirements: R2. `save_player_checkpoint` increments `revision`, `loadCheckpoint` selects `snapshot` only, so two devices overwrite each other silently. Either surface the revision or document the last-write-wins rule in player-facing terms.
- [ ] 13. Decide whether account sessions should outlive the tab.
    - Requirements: R1. Sessions use `sessionStorage`, so cross-device restore needs credentials again every browser session. Changing to a longer-lived store is a security decision, not a bug fix, and needs an explicit choice.
- [ ] 14. Define restart behavior for published room snapshots, or state that none exists.
    - Requirements: R5. `server/index.mjs` publishes `version: 1` envelopes; nothing in this repository reads them back, so restart restoration must not be implied.
- [x] 15. Remove the unused HTTP framework dependency and stop the health route from answering twice.
    - Requirements: R6. `express` was declared but imported nowhere, and three documents described it as serving the room; it is removed from `package.json`. `server/index.mjs` created the HTTP server with its own `/health` listener, so Colyseus's handler replied to the same request and raised `ERR_HTTP_HEADERS_SENT` on every health check; the health route now short-circuits and forwards all other requests to the Colyseus handlers. Checked 2026-12-02 on Node v22.23.4: two `/health` calls returned 200 `{"status":"ok"}` with no server error, `POST /matchmake/joinOrCreate/hospital` returned 200, and `scripts/verify-hospital-multiplayer.mjs` passed every group against an isolated server on port 2599 with exit 0.
- [ ] 16. Re-run the two-client protocol and phone browser scripts after the next protocol change.
    - Requirements: R7. `scripts/verify-hospital-multiplayer.mjs`, `scripts/verify-hospital-phone.mjs` and `scripts/verify-kiro-ui.mjs` run manually against isolated servers; record command, date and result in `docs/TASKS.md`.
