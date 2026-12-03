# Last Wave — Task tracker

Current scope (2026-12-03). Episode Two pairs players automatically, starts on physical floor 5 and descends to ground floor 1 for the two-player surge. See [FIVE_FLOOR_HOSPITAL_HANDOFF.md](FIVE_FLOOR_HOSPITAL_HANDOFF.md) for the story route.

## Shift-to-run in movement prompts (2026-12-03)

- The café movement lesson, courtyard Guide, shared Controls panel, and evacuation HUD explain holding Shift to run alongside WASD. The Controls panel identifies the mouse click as pointer capture. The README covers the shortcut in both episodes. [Kiro implementation plan](../.kiro/specs/entry-and-episode-01/tasks.md#tasks)
- On Node 26.8.2, scoped ESLint passed, and `node --test tests/dialogue.test.mjs tests/street-entry.test.mjs tests/wave.test.mjs` passed 31/31. The commercial Vite build passed with `--outDir verification.local/shift-control-copy-build`, and all four desktop prompts were found in its bundles. `node scripts/kiro-workflow.mjs verify` passed TypeScript and stopped at an import-order error in the account checkpoint test.
- The isolated muted Chrome process exited at launch with code 2147483651. The next browser check is to read the new café lesson and shared Controls text in a signed-in run.

## Hosted ward recovery, autosave and keyboard controls (2026-12-03)

- Render initially returned HTTP 200 for a reservation and HTTP 401 on the upgrade. The deployed origin setting expected one exact origin. Setting `ALLOWED_ORIGIN=https://last-wave-ecru.vercel.app` restored a 101 upgrade, and two isolated clients with that origin received snapshots in the same hosted room as 017 and 018. The later screenshot showed a reconnect HTTP 522 with `Retry-After: 120`. Colyseus also uses 522 for a room that has been disposed. The response body and Render event logs distinguish expiry from an edge-to-origin timeout. `/health` subsequently returned 200. The original room and the cause of the reported disconnect were not inspected.
- The new server uses one origin allowlist for reservations and upgrades. A local two-client smoke run passed HTTP 403 and upgrade 401 for a disallowed origin and one shared ward for clients on two allowed origins. The new client retains its recovery token on temporary failure and clears it when Colyseus confirms expiry. Live rooms expire on restart or after their two-minute reservation window.
- `Game.ts` restores gameplay focus after modal close. The shipped controller's mouse remains pointer-locked and movement keys also work with unlocked canvas focus. The isolated muted `verify-kiro-ui.mjs` controls segment passed pause and WASD after button and Escape dismissal. The full storyline walkthrough was not repeated for this change.
- In the focused `verification.local/verify-ward-e.mjs` run, the browser and SDK partner shared a live local room. Closing the browser's actual WebSocket hid the stale station prompt and **E** sent no action. The radio rejoined the same ward, fresh state restored canvas focus, and **E** opened the wristband without pointer lock. The player separately reported joining the hosted ward and successfully communicating and passing clues to their partner.
- The Episode One writer saves the committed beach and completed blackout once per scene boundary. The local write precedes account sync. The existing manual save handles a failed automatic attempt, and live Episode Two state remains room-owned.
- The focused `verification.local/verify-auto-blackout.mjs` run used muted Chrome on port 9256 and Vite on port 5193. It loaded a before-wave fixture, advanced the live evacuation through its gates, and read a version-5 `after-blackout` local slot with the continuation dialog open. The driver made no Save click. It closed the isolated browser and Vite server. Beach-arrival autosave was covered by the focused tests.
- Node 22.23.4. `node --test --test-reporter=spec tests/checkpoint-orchestration.test.mjs tests/ward-recovery.test.mjs tests/hospital-floors.test.mjs tests/hospital-phone.test.mjs tests/ward-api.test.mjs` passed 17/17. Scoped ESLint and `VITE_ASSET_POLICY=commercial npm run build -- --outDir verification.local/hosted-ward-recovery-build` passed. `node scripts/kiro-workflow.mjs verify` passed TypeScript and stopped at eight existing ESLint errors in `scripts/verify-checkpoint-login.mjs`, `tests/fixtures/forest-entry-harness.ts` and `tests/hospital-session.test.mjs`.
- Next action is to deploy the updated frontend and Colyseus server, then verify a two-player hosted reconnect from the same Vercel URL. For a repeating 522, check Render Logs and Events at the failed request time. The new delivery checklist is in [hosted ward recovery](../.kiro/specs/hosted-ward-recovery/tasks.md).
- Converted the four existing feature specs to Kiro's requirements-first layout with numbered acceptance criteria and task references. The recovery work uses the Kiro bugfix layout and the previously recorded checkpoint bugfix retains its task history. [Kiro workflow](../.kiro/README.md)

## Checkpoint, entry and hospital-progress exploration (expected-red baseline)

- Added deterministic Property 1 exploration coverage for the missing beach-arrival and after-blackout automatic saves, authenticated entry interleavings, canonical phone guidance, five-floor durable prefixes/reconnects, and client revision ordering. Production source and dependencies were not changed. Full evidence is recorded under task 1 in [the active bugfix plan](../.kiro/specs/checkpoint-login-hospital-progress-fix/tasks.md).
- Exact command: `node --test --test-name-pattern="Property 1: Bug Condition" tests/checkpoint-orchestration.test.mjs tests/forest-entry-state.test.mjs tests/hospital-pair.test.mjs tests/hospital-session.test.mjs`. It exited `1` as required for unfixed defect exploration: the prior Tideline and before-wave bytes remained, all ten role/floor guidance cases repeated the completed wristband, and all ten generated reconnect prefixes lacked explicit floor records, `nextStep`, and `progressRevision`.
- Material limits: the isolated entry browser timed out during `Page.navigate`, and direct Node import of `HospitalSession.ts` stopped on an extensionless TypeScript import under Node v22.20.0, below the package's declared runtime. Those entry-DOM and client-order assertions did not execute and are documented as source analysis only. The test-owned Vite/Chrome cleanup completed; no user server was stopped.
- Next action: task 2 was attempted and is blocked as recorded below; do not start production task 3 until the exact Property 2 command passes.

## Checkpoint, entry and hospital-progress preservation (blocked baseline)

- Observation-first seed `1592639746` (`0x5eedc102`) was run against unfixed owners before the Property 2 oracles were added. Episode One raw versions 1-5 loaded in memory as version 5 without a write; the separate Episode Two version-1 raw slot stayed byte-identical; invalid and unavailable writes retained prior bytes; manual controls left unrelated slots alone. Account writes serialized, used the bearer owner session plus publishable key, and left local recovery intact on cloud failure. Equal-revision ward positions updated, in-memory reconnect retained progress, and a fresh room did not restore a backend/browser snapshot.
- Added nine deterministic `Property 2: Preservation` tests across `save`, `online-account`, checkpoint orchestration, forest entry, hospital pair, and hospital session. The exact command was `node --test --test-name-pattern="Property 2: Preservation" tests/save.test.mjs tests/online-account.test.mjs tests/checkpoint-orchestration.test.mjs tests/forest-entry-state.test.mjs tests/hospital-pair.test.mjs tests/hospital-session.test.mjs`; it exited `1` with **7 passed / 2 failed / 9 total** in 30.703 seconds on Node v22.20.0.
- The save/account/hospital branches passed, including both roles on all five floor stages, rejection/idempotency, equal-revision movement and partner updates, transient disconnect effects, one-floor streaming, and fresh-run non-restoration. One checkpoint test used an over-specific contiguous source matcher and missed the existing newline-formatted `onlineAccount` / `.saveCheckpoint(1, ...)` call. The entry fixture did not load because Vite scanned an archived source-pack HTML file whose `site/main.js?v=212b21646c` dependency is intentionally absent; the isolated browser timed out before UI assertions.
- No production source or dependency changed. The failed tests were diagnosed, recorded, and not weakened or rerun. Node remains below the package's declared `>=22.23.2` runtime. No task-owned browser/server remains active. Next action is a separate test-harness correction task, followed by the same exact Property 2 command; production task 3 remains blocked.

## GitHub ignore rules (2026-12-03)

- Excluded the untracked PowerShell module cache at `Microsoft/`, local Vercel project linkage, Supabase CLI state and personal Claude settings. `git check-ignore` confirmed those rules and the eligibility of `.env.example`, the SQL migration, the Supabase verifier, prepared runtime assets and Kiro specs. `git ls-files -ci --exclude-standard` returned no tracked ignored files.
- On Node 22.23.4, `node scripts/kiro-workflow.mjs verify` passed typecheck, ESLint and **173/173 tests**. `npm run build -- --outDir verification.local/ignore-rules-build` and `git diff --check` passed. This change covers repository metadata and documentation. The next release action remains the hosted matchmaking and voice check below.

## Episode Two public matchmaking and ward voice (2026-12-03)

- Opening the Episode Two lobby starts a cancellable public search. The hospital loads after an authoritative snapshot confirms that two players share the ward. Matched rooms reserve the dropped player's seat for two minutes. Reconnect waits for a fresh snapshot, and the radio shows its reconnect control only when the socket is interrupted.
- Picking up a phone starts the text receiver. Microphone consent sends one correlated ICE request. The previous pickup and enable requests could land in the same rate-limit window and lose the request the voice attempt awaited. Both receivers show when they are waiting for consent and when they are negotiating. The private relay bridge falls back to configured STUN if it fails, and microphone denial leaves text and evidence usable.
- On Node 22.23.4, `node scripts/kiro-workflow.mjs verify` passed TypeScript, repository ESLint and **173/173 tests**. Standard and commercial Vite builds passed with separate output directories. `node scripts/verify-hospital-multiplayer.mjs` passed public matchmaking, the canceled seat, reconnect with the original role and clues, all five floors, reciprocal phone messages and shared escape with zero movement corrections. `node scripts/verify-hospital-phone.mjs` passed both consent orders, native bidirectional RTP from synthetic microphones, text, and track cleanup in muted Chrome. Its signaling is simulated separately from the live room script.
- `node scripts/verify-kiro-ui.mjs` passed against Vite on port 5188 and Colyseus on port 2597. It used development preview sign-in, one muted Chrome client and a real SDK partner. It checked the automatic lobby, cancel and reopen, separate wings, reciprocal phone clues, floor 5 to floor 1 descent, reunion, dual surge and shared escape. The browser trace recorded one authority correction at floor 5 spawn and zero unexpected browser or network errors.
- The local `node verification.local/verify-public-pair-voice.mjs` check ran two independent muted Chrome tabs against the live Colyseus room. Both tabs used the same room ID with distinct patient roles. One restored its socket and role after disconnect. Both walked to their phones, enabled synthetic microphones in sequence and received native audio RTP through live room signaling. Hangup stopped the partner's microphone. The disposable Chrome profiles were closed.
- Next action is to publish the updated browser build and matching Colyseus server, then test with two signed-in players on different networks using production TURN and physical microphones. The current implementation matches live connections and uses Supabase for account entry and checkpoints.

## Hosted sign-in repair (2026-12-03)

- Bound the account client's default browser fetch to the global object. Added a regression test for the receiver used by the sign-in request.
- Verified 170/170 game tests, typecheck, lint for both changed files, and the commercial Vite build. Isolated Chromium submitted both real test logins and read their account checkpoints. Two game networking clients joined the same live Render ward.
- Restart the game dev server and repeat the on-device two-account check before publishing the frontend.

## Free hosting review (2026-12-03)

- Reviewed both checkouts and current provider limits for the free playtest. Use one Supabase Free project for Auth, account checkpoints and NestJS PostgreSQL. Deploy NestJS first, then the Colyseus server in this repository, then the Vite client through Vercel Hobby's Git integration. Use `VITE_ASSET_POLICY=commercial` for the public build.
- The sibling `last-wave-backend` directory has no Git repository yet. For a two-service Render Free setup, NestJS receives traffic through public HTTPS with the existing internal bearer key. Both instances share the free workspace quota and can have a cold start. The Colyseus WebSocket origin setting checks the site origin. Account-only matchmaking would also require server-side Supabase token validation.
- Node 22.23.4 and pnpm 12.21.0. Frontend `pnpm run typecheck`, `pnpm run lint`, `pnpm test` and `pnpm run build --outDir verification.local/free-hosting-review-client` with the public asset policy all exited 0. Tests passed 169/169. The build contained 171 files at 85,465,445 bytes and excluded all five non-commercial models in the asset manifest. Backend `pnpm typecheck`, `pnpm lint`, compilation to an isolated CommonJS output directory and `node --test` on the compiled suite passed, 4/4 tests.
- Next action is to create the Supabase project, apply `supabase/migrations/202612010001_player_checkpoints.sql`, and initialize the private GitHub repository for NestJS. Use the Supabase session pooler for `DATABASE_URL` and apply the separate ward migration before checking `/health/ready`. Hosted sign-in, database writes, cold starts, two-client gameplay and WAN voice still need verification. Start with ward text for the playtest. Add custom SMTP if public email confirmation is enabled and a TURN relay if voice needs to work across restrictive networks.

## LW-FIX003 - Street frame cost and inverted hospital copy (2026-12-02)

- **Street stutter.** `StreetLife.update` rebuilt an obstacle array per walker per frame and compared every walker against every other with `Math.hypot`: at 51 walkers that is about 2,600 square roots and 50+ array allocations each frame, plus a re-read of every scenery obstacle per walker and a `map`/`filter` pass for the car yield check. The beach had the same pattern and it was fixed there (48.14 ms to 30.94 ms). The street now reuses three scratch arrays, compares squared distances against the same 2 m neighbourhood, gathers scenery positions once per frame rather than once per walker, and fills the on-road list without allocating. Behavior is unchanged: the same obstacle set, radii and order reach `stepStreetWalker`, and scenery cannot move or change enabled state inside a frame. `carBlocks` and its closure now take a structural point so cached positions need no `Vec3`.
- Not yet measured: no before/after frame sample was taken on the street. The removed work is a code-level fact; the resulting frame time is not. `scripts/verify-neighborhood.mjs` is the script to measure it.
- Note that the LW-DRESS001 pass raised walkers from 45 to 51, which increased the quadratic term by about a quarter before this fix.
- **Inverted route copy.** `src/ui/HospitalNetworkPanel.ts` told players they wake on floor one, search upward and meet at floor five, which is the superseded direction. It now states waking on floor five, descending, and meeting on the ground floor. A sweep of `src/` found no other player-facing copy with the old direction.
- The same panel now explains that the ward code is invented by the players and shared between them, rather than implying it is issued by the game.
- Checks on Node v22.23.4: `node scripts/kiro-workflow.mjs verify` exit 0, typecheck, repository ESLint and **169/169 tests**.

## LW-SUBMIT001 - Submission hardening after adversarial audit (2026-12-02)

An independent audit was run against the repository as a hostile reviewer would read it. Findings and the fixes made here:

- **Evidence now ships.** `verification.local/` is ignored, so all 50 verification citations were unverifiable from a clone. Added `docs/evidence/` with 11 curated artifacts (903 KB) and an index stating the command, what each artifact shows and what it does not cover: the muted five-floor walkthrough captures and its empty browser-error list, the native WebRTC phone report (Chrome 158, `actualNativeWebRtc: true`, inbound RTP on both roles, all tracks ended and contexts closed after hangup and focus loss), the beach-life ten-assertion report, and the workflow verification report.
- **Supabase writes could not have worked.** Both checkpoint functions were `security invoker` while `authenticated` holds only a select grant and a read policy, so every save and delete would have failed with permission denied; `tests/online-account.test.mjs` stubs `fetch` and could never catch it. Both are now `security definer` with the reason recorded inline; they still derive the row from `auth.uid()` and take no user id.
- **The second pumpkin system is now extracted and tested.** The previous entry claimed placement had moved into testable data, but a 28-entry literal remained inside the draw loop in `HospitalHalloween.ts`, so the real pumpkin count was about 500, not the 220 claimed. `HOSPITAL_LANTERN_SPOTS`, `COMPACT_LANTERN_COUNT` and `lanternSize` now live in `hospitalDressing.ts`, and the test checks them the same way. It found two placements that had shipped clipping `annex-chair-017` and `annex-archive-017`; both moved along the row to 12.9 and 17.1, with a comment that the test fails if they are restored.
- **README gaps closed.** Added a two-terminal cooperative quick start with ward codes and the phone requirement, an environment variable table, the instruction to build with `VITE_ASSET_POLICY=commercial` for any contest or public distribution, a warning that a production build needs a configured Supabase project because the development preview is compiled out, and review entry points. Corrected the stale sign-in step, the beach size, the population figures and the asset count, which read 28 prop GLBs against **142 tracked GLBs / 87.5 MB**.
- **Contradictions reconciled.** `AGENTS.md` no longer says the story ends at the blackout or that future scenes must not be implemented. `ASSET_LICENSES.md` no longer says commercial exclusion is unautomated, since `vite.config.ts` implements it; verified by building with the commercial policy and confirming no `-NC` file reaches `dist/assets/models` (32 model files, none non-commercial). Current-status test counts are now 169 across `ARCHITECTURE.md`, `AGENT_CONTEXT.md`, `ACTIVE_TAKEOVER_HANDOFF.md` and the specs.
- **Repository tidied.** The three root concept PNGs, the original implementation prompt and the superseded review artifact left the repository root; `DESIGN.md` became `docs/DESIGN_SUMMARY.md`. References to the removed prompt and review file were rewritten rather than left dangling.
- **Added `docs/HIGHLIGHTS.md`**, a reviewer's entry point naming where the engineering is, each item citing the file and the test or artifact behind it, ending with the unfinished work.
- Checks on Node v22.23.4: `node scripts/kiro-workflow.mjs verify` exit 0 with typecheck, repository ESLint and **169/169 tests**; full and commercial production builds exit 0; temporary output folders removed.
- **Still open, and the reason this is not submission-complete:** no public deployment or hosted Supabase project, so a judge cannot play the hospital without running two local processes; the corrected floor-5-to-ground-floor-1 route still has no browser acceptance run (spec task 19); 68 pack-sourced GLBs have collective but not per-file licence records inside the repository; `react`, `react-dom` and both type packages remain declared and unimported; the historical half of `ACTIVE_TAKEOVER_HANDOFF.md` still contains agent scratch notes; `src/core/Game.ts` remains one 1,094-line function.
- Next action: deployment and hosted authentication, then the floor-5-to-1 browser acceptance run.

## LW-DRESS001 - Halloween dressing pass and workflow comparison (2026-12-02)

- Added `.kiro/specs/halloween-dressing-and-ambience/` (requirements R1-R6, design with a before/after count table, 7 tasks) and implemented it.
- Hospital wards: pumpkin placement moved from a literal inside the draw loop to `src/episodes/episode-02/hospitalDressing.ts`, a module with no engine imports, and raised from 16 to **22 spots per wing per floor** (11 for reduced-detail runs). Across two wings and five floors that is 220 pumpkins, up from 160.
- Added `tests/hospital-dressing.test.mjs`: all solids are axis aligned, every spot is inside `insidePairFloor` for both wings, no spot overlaps a wall, prop, barrier, machine, gate or the exit, and the reduced set is every other spot. The first run rejected a candidate that clipped `annex-partition-0-5`; a position scan replaced it with `[2.4, -6.5]`.
- Street: six more blocks use supplied building models (`market-street-building-3`, `-4`, `-6`, `-8`, `west-seafront-shop-0`, `-2`), taking placements from 24 to **30** with collision boxes unchanged, so no saved checkpoint position is displaced. Walkers went 45 to **51** and moving vehicles 14 to **16**, all on existing sidewalk loops and lanes, using no non-commercial model.
- Checks on Node v22.23.4: `node scripts/kiro-workflow.mjs verify` exit 0 with typecheck, repository ESLint and **166/166 tests**; `vite build` exit 0; `VITE_ASSET_POLICY=commercial vite build` exit 0. Temporary output folders were removed.
- Added `docs/KIRO_WORKFLOW_COMPARISON.md`: Episode One was built without Kiro specs and the hospital with them, with the commit dates, the artifact differences, the owner's first-hand account labelled as such, and the limits of the comparison, including that Episode One has the higher test density and that the hospital's first draft predates the spec by one day.
- Limitations: no physical-device check of the added density, and the muted browser suites were not re-run in this pass.
- Next action: structure arrangement (root images and review artifacts into `docs/`), then the asset-pipeline spec and the submission document.

## LW-KIRO-CLEAN001 - Kiro automation, missing spec and dependency cleanup (2026-12-02)

- Added three hooks that fire during ordinary work rather than only on spec tasks: `session-context.json` (`SessionStart` prints the current scope and open tasks through a new `kiro-workflow.mjs brief` mode), `code-quality.json` (`PostFileSave` lints the single saved `.ts`/`.mjs` file) and `asset-license.json` (`PostFileCreate` under `public/assets/` requires a source and licence record). All four hook files validated with no warning from Kiro IDE 1.5.49; `brief` and the single-file lint both exit 0.
- Added `.kiro/specs/online-accounts-and-backend/` (requirements, design, tasks) for the account, cooperative-room, phone and backend-bridge subsystem, which previously had no spec of its own. Written from a file-level audit of `src/networking/`, `server/`, `supabase/` and the tests that cover them.
- Removed the unused `express` dependency: nothing in `src/`, `server/`, `scripts/` or `tests/` imports it, while `src/networking/README.md`, `docs/KIRO_HOSPITAL_HANDOFF.md` and this tracker described it as serving the room.
- Fixed a defect that removal exposed: `server/index.mjs` answered `/health` from its own listener and Colyseus answered the same request, raising `ERR_HTTP_HEADERS_SENT` on every health check. The health route now short-circuits and forwards all other requests to the Colyseus handlers.
- Resolved contradictions between documents rather than deleting the inconvenient side: the NestJS/PostgreSQL/TURN status (marked done in one spec, open here, "future" in `ARCHITECTURE.md`) now reads consistently as an optional out-of-repo service with an in-repo bridge; `docs/KIRO_HOSPITAL_HANDOFF.md` no longer says permanent accounts are unimplemented; and `.kiro/specs/hospital-coop/requirements.md` now states the development-build local preview as the single exception to authenticated entry, matching `src/entry/ForestLogin.ts`.
- Checks on Node v22.23.4: `node scripts/kiro-workflow.mjs verify` exit 0 (typecheck, repository ESLint, **162/162 tests**) after the dependency removal; isolated server on port 2599 returned 200 `{"status":"ok"}` twice with no error and 200 from `POST /matchmake/joinOrCreate/hospital`; `scripts/verify-hospital-multiplayer.mjs` passed every group with exit 0 against that server, which was then stopped.
- Open decisions for the owner: `react`, `react-dom` and both type packages are declared but never imported and no `.tsx`/`.jsx` file exists, so they are either removed or kept deliberately for the planned UI; and `.agents/` duplicates `.claude/` across 36 files each.
- Limitations: no physical-device, hosted-Supabase or WAN relay check was performed, no production build or browser suite was re-run in this entry, and nothing was committed.

## LW-KIRO-DOC001 - Kiro usage documentation and hook trigger repair (2026-12-02)

- Updated `.kiro/README.md` to state that Kiro specs and steering guided requirements, core implementation, and verification throughout development; removed the introduction-date and imported-history caveat.
- Repaired `.kiro/hooks/project-workflow.json`. The two spec-task hooks used the Kiro 0.x trigger names `PreTaskExecution` and `PostTaskExecution`, which the installed IDE rejects, so only the `PreCompact` hook was active: `~/.kiro/logs/20261202T092702583-34648/kiro.log` holds `[hooks] Hook trigger is not a recognized name` for both at 09:27:05.135Z followed by `hooks.reload.loaded {"read":1,"registered":1}`. The triggers now read `PreTaskExec` and `PostTaskExec`, and each hook carries a `description`.
- Runtime check of the repair, Kiro IDE 1.5.49 re-validating the file on each save: with `PostTaskExecution` restored for one save it warned about that hook alone and left `PreTaskExec` and `PreCompact` unflagged (09:45:02.923Z and 10:09:54.904Z); with all three current triggers saved it logged no hook warning (10:10:29.341Z).
- Source analysis, separate from the log evidence: the trigger list in `extensions/kiro.kiro-agent/dist/extension.js` of IDE 1.5.49 contains `PreTaskExec`, `PostTaskExec` and `PreCompact`, and neither `*Execution` name. The kiro.dev hook documentation lists the same `*Exec` spellings.
- Hook command actions, Node v22.23.4: `node scripts/kiro-workflow.mjs context` exit 0 (248 lines of task list plus contributor handoff); `node scripts/kiro-workflow.mjs verify` exit 0 with typecheck, repository ESLint and **162/162 tests**, recorded in `verification.local/kiro-workflow/verification.json`.
- Removed the claims that hook event dispatch is unconfirmed or that the automation may not run outside the IDE, in `.kiro/README.md`, this tracker and spec task 12.
- Limitations: the `registered` count appears only in the session-start reload, so the next Kiro IDE session's `kiro.log` is where `registered:3` will show. No spec task ran in this session, so no `PreTaskExec`/`PostTaskExec` invocation is recorded in the IDE log. Builds and browser suites were not re-run; no application code changed.
- Next action: continue the current corrected-route authenticated two-client acceptance when a configured test account is available.

## LW-M002 closeout continuation — 2026-12-01

- Full repository suite: **158/158 passed** on Node 22.23.4. TypeScript and ESLint passed.
- Frozen production build passed to `dist-hospital-verification`; the commercial production build also passed. The repository's normal `dist` now contains the commercial-policy build.
- Muted isolated Chrome production walkthrough passed the actual episode handoff, pairing, casebook/map, portrait evidence view, all five streamed floors, both reciprocal phone clues per floor, each authorized stair transition, final dual-contact release and shared escape. Browser exceptions: **0**. The runner closed its isolated Chrome and partner client.
- During the five-floor walkthrough, the client retained exactly one floor-world child; floor render-count spread stayed below the runner's 80-component tolerance. At the final scene sample: **538 draw calls, 1,459 render components, 16.6 ms frame time** at 1440×1000. These are isolated desktop observations, not target-device performance acceptance. First-ward and floor-five evidence captures were visually reviewed.
- Shift harness passed with the stock PlayCanvas controller, Ammo physics and actual character rig/animation: old settings 14/2 measured **0.79 m/s walk / 2.07 m/s Shift**, while shared 20/4.5 measured **1.34 m/s walk / 7.74 m/s Shift** and entered the `sprint` pose. Mean frame time was **16.66 ms**. The 7.74 m/s sample stays below the server's 9 m/s movement budget. Headless Chrome cannot acquire real pointer lock, so pointer-lock eligibility was emulated while CDP keyboard events drove the controller; this is not physical-device input acceptance.
- Episode One beach performance remains open. The prior tuned 561-person headless measurements in the historical LW-A004 evidence vary from 78.8–100.6 ms mean and 1,781–1,801 draw calls; no representative-device performance acceptance is claimed.
- `git diff --check` passed. Scoped `prettier --check` flagged all five updated handoff Markdown files; they were not wholesale reformatted because those files contain long historical records. No code source was changed in this continuation.
- Next action: continue Episode One beach profiling on representative hardware. Keep physical-device, Firefox/Safari, PostgreSQL container and hosted TURN limits explicit. No commit, push or deployment was made.

## LW-UI003 - Cinematic view obscured by modal theme (2026-11-29)

- Fixed user-reported opaque intro panel and pale speech text: exclude cutscene dialogs from modal decoration; scope the themed backdrop to decorated dialogs.
- Typecheck, lint and production build passed. Muted Chrome regression: nine real-component dialogue/broadcast/automatic-wave cases across desktop, portrait and short landscape passed; journal styling and black transitions preserved.
- Actual muted Chrome forest-to-cafe Play story smoke check passed: broadcast and friend dialogue show the 3D scene through transparent overlays; speech text is dark/readable. No gameplay state/checkpoint changes. See [CINEMATIC_VISIBILITY_FIX.md](CINEMATIC_VISIBILITY_FIX.md) for exact before/after and reproduction.
- Next action: refresh the running game to load the corrected stylesheet; keep the unresolved multiplayer post-phone walkthrough and database/TURN acceptance separate.



## Final continuation evidence - 2026-11-29

- Game: 146/146 tests, typecheck, lint, scoped formatting, diff whitespace, full build and commercial build passed. Shared swept doorway routing is implemented and actual browser records-room traversal recovered the file.
- Live protocol: two real Colyseus clients passed both reciprocal phone clue stages, scoped ICE/signaling/text, reconnect, reunion, pause cancellation, solo-surge rejection, sustained dual release and shared escape with zero movement corrections.
- Voice: muted isolated Chrome with synthetic microphones passed native RTCPeerConnection, live local/remote tracks and inbound RTP, text/evidence, hangup and focus/background cleanup. This is local media verification, not WAN TURN or physical microphone acceptance.
- Backend: canonical separate project is `../last-wave-backend`. Its actual-folder build, typecheck/lint and four tests passed. Standalone startup passed after adding Express as a direct dependency. Game WardApi successfully called the real Nest ICE endpoint; with no TURN configured it correctly returned relayConfigured=false and no relay servers. Readiness correctly returned503 while PostgreSQL was unavailable. Frozen offline install and Compose configuration passed. `.env` files are generated, ignored and linked locally; no secrets are exposed in browser code.
- Complete graphical walkthrough is NOT accepted: it passed entry, casebook/map, records recovery and a captured reciprocal load-chart exchange (`verification.local/kiro/13-phone-chart.png`), then stopped responding after the first phone exchange; later inspection showed connection lost. Exact cause is unresolved, potentially affected by the long-running test environment. The runner now has bounded CDP requests. The interrupted runner8974 and its isolated browser were closed. The attempted procedure/mortuary/corridor camera captures retained the old player camera and are invalid for visual acceptance; do not use them as proof of those rooms.
- Docker Linux engine is stopped; live Postgres migration/revision concurrency, container image build and cross-network TURN remain unverified. No public deployment, physical-device acceptance or blind puzzle timing was performed. No automatic Colyseus restart rehydration is implemented.
- Next concrete action: rerun the production browser walkthrough with bounded CDP calls and a fresh isolated profile, investigating the post-phone close/disconnection before claiming full graphical acceptance; then start Docker locally and verify migration/write/read/conflict behavior. Use the sibling backend README for deployment.


## LW-M002 - Reciprocal phone clues and separate backend (2026-11-29, in progress)

- Implemented physical phones, explicit microphone voice plus text fallback, first opposite-ward load chart exchange and later gate authorization exchange. Server validates both players at phones, scopes signaling to their room and grants received evidence.
- Added private WardApi bridge for Nest ICE and revisioned snapshot persistence. Separate NestJS service is copied to `../last-wave-backend`; four tests pass including real HTTP authentication/ICE and database-down503 readiness. Docker/Compose, Postgres migration and coturn setup are provided; live database/deployment verification remains pending because the Docker Linux engine is stopped.
- Fixed differing doorway corner samples with shared swept segment validation and .35m clearance; added regression test. Preserved local checkpoint versions and Episode One.
- Checks: 146/146 game tests passed; typecheck and lint passed. Earlier real WS run passed reciprocal phone signaling/text/evidence and shared escape with zero corrections. Final native voice harness passed: two native RTCPeerConnections, live synthetic microphone/remote tracks, inbound RTP, text/evidence and cleanup on hangup/focus loss. Full and commercial builds passed; complete browser gameplay run is in progress.
- Next action: complete/build/test backend, copy it to sibling with required filesystem approval, verify current server/game builds and phone browser flow, then update final evidence. Public deployment, cross-network TURN, physical devices and blind puzzle timing remain open.
- Takeover: [ACTIVE_TAKEOVER_HANDOFF.md](ACTIVE_TAKEOVER_HANDOFF.md).


## LW-M001 ? Paired Kiroween hospital, shared radar and modal family ? 2026-11-28

The owner's latest direction extends the supplied Kiro implementation brief with live two-player hospital cooperation. Earlier solo-only/map-card records below are historical.

- [x] Read the master prompt, three local PNG references, current hospital/story handoffs, scene/save/UI ownership and existing dependencies. Preserve Episode One and both local checkpoint versions.
- [x] Add a two-seat Colyseus/Express backend in the same repository, with public/private-code matchmaking, role assignment, server-owned evidence and proximity, collision-checked movement, bounded messages and 120-second reconnection. NestJS/PostgreSQL are not required for this live chapter.
- [x] Build two isolated 30 ? 26 m investigation wings and the shared surge chamber. Separate spawns are 66 m apart; walls/gates and undisclosed remote positions prevent early meetings. Independent toe-tag/records and load-balancing puzzles lead to Camera 04, isolation release and Find your partner.
- [x] Require two distinct players at contacts 16 m apart for six continuous server seconds. One operator cannot release the exit. Movement away, pause/focus loss, stale heartbeats and disconnect reset an incomplete charge. Both players share the escape ending.
- [x] Add original geometric blood pools, a covered procedure body, coffin, skull, pumpkins and barred mortuary viewing windows. Reuse the existing prepared hospital models/textures and character rigs; no additional GLB/raster downloads. Add captioned intercom, preset radio, hints and optional synthesized sound.
- [x] Replace the old presented objective/map card with one shared radar and expanded map across foundation/street/restaurants, beach and both wards. Use actual authored geometry, clearance routing, character heading, M/tap, pan/zoom/recenter and modal input suspension. Keep mission text/progress and Replay intro accessible.
- [x] Share copper/pine native-dialog styling, accessible controls and clue review. Casebook reopening uses the same renderer; wristband/file/recording treatments retain selectable evidence. Camera 04 offers replay/pause/transcript actions. Keep cinematic loading/blackout backgrounds black.
- [x] Protect local version-5 Episode One and version-1 Episode Two slots during live play. The legacy local exit now directs new play into matchmaking; historical completed local checkpoints remain readable.
- [x] Validate locked dependencies with `pnpm install --offline --frozen-lockfile`. Explicitly deny the optional msgpackr native install script through `pnpm-workspace.yaml`; JavaScript fallback works.

Verification: full suite **140/140 passed** on Node **22.23.4**; final focused multiplayer/routing tests **6/6 passed** after layout refinements. Real Colyseus verification with two SDK clients passed separate roles/hidden positions, reconnect retaining evidence, independent investigations, reunion, solo rejection, pause cancellation, six-second dual release and shared escape, with **zero movement corrections**. Initial muted Chrome flow passed normal episode handoff, evidence/casebook/map nesting and portrait overflow without runtime exceptions. Final production build/UI/check results are appended below.

Limits: no public deployment or durable online saves; rooms are in memory. No microphone/live voice chat or recorded voice acting. Named-device performance, Firefox/Safari, blind 5?10 minute puzzle timing and before/after performance measurements remain unverified. Do not treat desktop emulation as physical acceptance. No later zone, commit or push is included.

Next action: run blind two-person playtests and named phone/laptop acceptance, tune puzzle pacing and readability from that evidence, then deploy the Node/WebSocket service when hosting is selected. Full ownership/reproduction is in [KIRO_HOSPITAL_HANDOFF.md](KIRO_HOSPITAL_HANDOFF.md).

## South Ward visual and navigation redesign - 2026-11-28

The South Ward now follows the supplied abandoned-hospital reference while preserving the Patient 017 story route and version-1 checkpoint geometry. The bright placeholder room was replaced with a darker, decayed ward: high barred windows and directional daylight, green dado walls, water/peeling stains, floor grime, exposed rails and rusted pipework, clinical beds, a live Patient 017 monitor and IV stand, privacy curtains, and an abandoned procedure bay with an operating table, twin surgical lamp, anaesthesia machine, instrument trolley and ceiling service column. Clues, breaker logic, service-exit gating and all quest positions remain unchanged.

- [x] Added ten directly downloadable CC0 clinical GLBs from the user-supplied **Hospital Wards and Clinic Operations** source family. The prepared hospital set is now 23 GLBs plus eight PBR JPEGs, **2,248,865 bytes**. Exact source/CDN URLs, catalogue AI disclosure, sizes, bounds and SHA-256 hashes are in `hospital.prepared.json`; full and commercial policies use the same set.
- [x] Replaced the hospital objective card with a clean live South Ward floor map. It derives walls and room labels from `hospitalLayout.ts`, keeps real door gaps open, tracks player and canonical next-objective positions, draws a route line and retains an accessible rounded distance label. Episode One keeps its existing quest/navigation UI.
- [x] Preserved save compatibility: replacement beds keep the prior authored collision envelope; new medical dressing and decay layers add no checkpoint solids. `last-wave.episode2.checkpoint` remains version 1.
- [x] Added desktop, portrait and short-landscape map behavior. Reduced motion removes target pulsing; compact devices retain fewer shadow lights/decay details.

Asset selection limitation: Sketchfab confirms the proposed tris.blend bed as CC Attribution, but its official download requires an authenticated account and no file was supplied. The supplied free heyheythere sampler URL returned 404 while its parent currently exposes the paid full pack. Neither is deployed. The redesign uses the supplied operating-theatre source and its individual CC0 ward components instead.

Verification on supported Node 22.23.4: `pnpm lint`, `pnpm typecheck`, **134/134 tests**, full and commercial production builds, scoped formatting, diff whitespace and **31/31 prepared hospital hashes** passed. The muted production Chrome flow passed **12/12 groups** with zero unexpected issues and closed its isolated browser. It verifies that Episode One has no ward map, the hospital map tracks a teleported player and advances targets, fault recovery still works with the expanded 23-container set, portrait/short-landscape/reduced-motion layouts fit, all clues/power/exit/save paths remain intact, and teardown is clean. Entry-room, procedure-bay, corridor, desktop-map, portrait-map and short-landscape captures were inspected. Diagnostic headless desktop timing was 20.94 ms mean / 25.80 ms p95 with 34 draw calls and 243 render components; this is not target-device acceptance. Final semantic review is **APPROVED** after checking `AssetListLoader` terminal-event semantics against the installed PlayCanvas 2.23.3 source.

Remaining: the feasibility gate still requires representative phone/laptop frame time, memory and load time. Hospital grounds, Lantern Hub and later Episode Two zones remain out of scope.

## Episode Two South Ward interior prototype - 2026-11-27

A bounded Episode Two prototype now continues from the completed Episode One blackout. It lazy-loads a 30 × 13 m South Ward interior, Clues 01–03, the free-order **Patient Unknown** investigation, a readable casebook, a facilities note, a harmless ward-light overload, security/service-door breakers, a keycard-gated exit and an honest end-of-slice card. No hospital grounds, Lantern Hub, multiplayer, backend or later clue is included. Ownership and reproduction details are in [EPISODE_02_SOUTH_WARD_HANDOFF.md](EPISODE_02_SOUTH_WARD_HANDOFF.md).

- [x] Added rollback-safe **Continue to Episode 2** loading with retry/back recovery. Model and texture requests settle as a group; any failure removes/unloads every attempted model and destroys every successful sibling texture before retry. Production browser fault injection covers both failure types.
- [x] Added a separate `last-wave.episode2.checkpoint` version-1 snapshot for South Ward position, quest, inventory and breaker state. Episode One remains `last-wave.checkpoint` version 5 and is byte-preserved through Episode Two save/load/delete/restart.
- [x] Added 13 prepared hospital prop GLBs and eight PBR JPEGs (1,933,721 bytes), a reproducible manifest/script and shipped CC0/CC BY 3.0 credits. Both asset policies include the set; all 13 props are placed.
- [x] Kept the unbuilt exterior safe: the service exit remains closed until the other four investigation objectives are complete, and an invisible prototype-boundary collider keeps the opened threshold on supported ward geometry.
- [x] Prevented the after-blackout ending from opening over an active checkpoint menu; the ending now hides while that menu is open and returns after close. The slice-end card also owns the J shortcut instead of permitting a second journal modal.
- [x] Corrected the hospital HUD progress label, neutral casebook/item language and clue-document text contrast.

Verification on supported Node 22.23.4: `pnpm lint`, `pnpm typecheck` and **134/134 tests** passed. Full and commercial production builds passed sequentially; one earlier parallel build pair contended for the same `dist/` file and the commercial command was rerun alone. All 21 prepared hospital hashes passed. A local-only muted production Chrome smoke run passed **12/12 groups** with zero unexpected console/network issues and closed its isolated browser. It covered after-blackout entry; blocked-model and blocked-texture retry/back; lazy asset replacement; all three readable clues; incomplete-evidence exit gating and the supported prototype threshold; partial and completed Episode Two save/load while preserving Episode One; portrait/coarse-pointer/reduced-motion presentation; note and breaker behavior; neutral casebook/journal persistence; slice-end shortcut ownership; keycard/exit completion; and teardown. Final captures and the report are under ignored `verification.local/hospital/`. A semantic review of that solo South Ward prototype returned approved; the review file was removed on 2026-12-02 because the five-floor paired hospital superseded the slice it covered, and an approval of retired work reads as current otherwise.

Limitations: this is the ward interior prototype, not the two-zone feasibility slice. The draft's sit-up awakening, recovered prior belongings, flashlight, richer footage playback/transcript controls, hospital grounds and daylight exploration are not implemented. The protagonist currently starts standing with a fresh Episode Two inventory. No checked-in hospital browser runner exists. Headless desktop timing is diagnostic only; representative phone/laptop frame time, memory and load time, physical-device input, short landscape and hardware audio remain unaccepted. The private 017/018 timeline and route-writing pass is still unchecked.

Next action: review the prototype against the story draft and decide the awakening/inventory/presentation substitutions. Then complete the checked writing pass. Do not start Lantern Hub or later zones until that review; the South Ward plus Lantern Hub feasibility gate still requires named target devices and measured budgets.

## Episode Two scope correction - 2026-11-19

Documentation only. Requested corrections: hospital/Kiroween belong to Episode 2, not Episode 1; the oversized city is cut to a feasible plan; the networked and database services are separate from the browser game.

- [x] Moved the hospital, escape puzzle, Kiroween quests and closing transmission out of "Episode 1 — Story" into a new "Episode 2 — Story" roadmap group. Episode 1 now ends at after-blackout.
- [x] Replaced the 2.4 x 1.8 km (4.3 km²) city with six streamed zone scenes, each at most the proven 320 x 240 m, about 0.25–0.3 km² walkable in total, plus a non-walkable skyline backdrop. The nine named districts are kept and mapped onto the zones. Walking route 1.5–2.5 km; duration 90–150 minutes. These are planning targets, gated by a measured vertical slice (South Ward plus Lantern Hub) on a representative phone and laptop.
- [x] ARCHITECTURE.md: future module paths now name `episodes/episode-02/` (hospital, zones) and add an Episode 2 persistence/service boundary. EPISODE_01.md and AGENT_CONTEXT.md updated to match.
- [x] Recorded that Colyseus, NestJS and PostgreSQL are separate services reached through typed adapters, and that the version-5 local checkpoint is unchanged.

No source, asset or save-contract change; tests/browser runs not repeated. Next action unchanged: the writing pass above, then the feasibility slice.

## Episode Two story draft - 2026-11-18

- [x] Read the preserved Episode 01 story/design DOCX sources, EPISODE_01, GAME_DESIGN and current continuation context. Drafted [Episode Two — The City Beneath the Trees](EPISODE_02_STORY_DRAFT.md) as narrative only.
- [x] Followed the user's revised boundary: Episode Two starts at hospital awakening, continues into a large wooded Kiroween City and introduces the first opt-in real-player encounter. The original sources placed hospital/city in Episode One; they remain preserved historical drafts.
- [x] Included exactly ten major clues, their locations, evidence/uncertainty, animated readable discovery views, journal treatment, cooperative tasks, independent hospital escape, solo/partner recovery intentions, the four original city quests and a proposed finale. Proposed nine named districts (originally across about 2.4 x 1.8 km; reduced on 2026-11-19 to six streamed zones, see below), with transport, shortcuts and inhabited social spaces.

Verification: compared narrative continuity against both original DOCX texts and the implemented blackout reference; confirmed exactly ten numbered major-clue sections. The draft is approximately 7,600 words. `pnpm lint`, `pnpm typecheck`, `npm run build`, scoped Prettier and `git -c core.autocrlf=false diff --check` passed. These checks used the available Node 22.20.0 / pnpm 10.32.1; pnpm warned that the project requires Node >=22.23.2, so this is not supported-runtime acceptance. No runtime files or architecture contracts changed; repository tests and browser gameplay checks were not repeated for this writing-only task. Reviewed the documentation diff and new draft; no commit or push performed.

Limitations: new dialogue, supporting cast, clue specifics, ending and city dimensions are proposals. City feasibility, duration, multiplayer behavior and clue presentations are not implemented or playtested. Existing performance/device and runtime acceptance work remains open. The wave's cause, beach friend's fate and hospital claims remain unresolved.

Next action: review the story draft, then refine complementary 017/018 perspectives, the private mystery timeline and a district route plan. Hospital/multiplayer implementation requires a separate task; the playable story still ends at blackout.

## Bridge rim wall clipping fix - 2026-11-17

Reported: the two forest figures walked through stone walls to get on and off the bridge. Cause: each calibrated `dungeon-wall` is 4.8 m tall and its top 1.2 m is a vault spring curving away from the shaft. Three courses stacked from the 13.2 m pit floor (bases -13.2, -8.4, -3.6 m) left that spring 1.2 m above the ground along both rims, across both bridge approaches. The figures wait at the west rim from about 15 to 32 s and leave over the east rim, so they stood and walked inside it.

Fix, in `src/entry/ForestDungeon.ts` only: the third course now starts at `rim - wallHeight` (-4.82 m), overlapping the middle course and ending 2 cm below the 0 m ground. A 1 x 0.9 x 20.02 m `dungeon-stone-coping` box in the existing cornice stone caps each rim (x -0.5 and 10.7), covering the buried spring and leaving a level step onto both approach ramps. Bridge, ramps, performer paths, timings and assets are unchanged.

Checks on Node 22.23.4: typecheck, lint, **126/126 tests** and production build passed. Prettier passes on `ForestDungeon.ts`, TASKS.md and AGENT_CONTEXT.md; FOREST_BRIDGE_HANDOFF.md and DESIGN.md already failed it at HEAD (stray blank lines) and were not reformatted. `git diff --check` is clean. A scratch sweep moved both performers' 0.4 x 1.55 x 0.4 m bodies through all scenery mesh bounds every 0.05 s from 0 to 44 s on the production build. Dungeon contacts went from two (man 470 samples, 9.38-37.95 s; woman 367 samples, 14.68-32.95 s) to **none**, and the highest dungeon mesh dropped from +1.2 m to -0.02 m. `scripts/verify-forest-bridge.mjs` passed **6/6 groups** with zero console/network issues. Before/after rim, pit-interior and overview captures were compared; the shaft lining still reads continuously from inside the pit.

Recording: `verification.local/film-crossing/forest-crossing.mp4` (H.264, 1440 x 1000, 7,110,413 bytes, 17.2 s) shows the film camera from 31 to 38 s in real time, then west- and east-rim close-ups at half speed. `forest-crossing-preview.webp` is a 720 x 500 animated preview of the same cut. Frames were stepped at 1/30 s in muted headless Chrome and replayed through Chrome's MediaRecorder, which adds a 2.2 s lead-in and one 0.13 s hitch near film time 35.5 s. Before/after stills: `verification.local/crossing-baseline/` and `crossing-fixed2/`. Scratch tools: `crossing-scan.mjs`, `film-capture.mjs`, `assemble-recording.mjs`, `encode-video.mjs` in `verification.local/`.

Not changed: the sweep still finds pre-existing contacts away from the bridge. At about 4-7 s the woman's line (z 1.25) crosses the three-pumpkin cluster at x -6.4 to -7.2, and the man's line (z 0.6) brushes that cluster and the lantern at (-6.3, 0.4). The fir (2-4.9 s) and canopy (37.1-38 s) hits are bounding-box only: the fir is bare trunk below about 1.8 m and the canopy trunk is about 6.6 m from the bridge. Physical-device checks remain under LW-F002. No commit or push. Next action: user review of the recording, then decide whether to move that pumpkin cluster and lantern off the walking lines.

## Halloween dungeon continuation - 2026-11-16

The supplied Andrew Jepson dungeon kit now lines the shaft with calibrated masonry, arches, floor tiles, bars and torches. The 34.6 MB raw file is preserved under ignored asset-library; the prepared shared-module GLB is 3,303,636 bytes. Two original animated goblin sentries, grounded pedestals, orange pumpkin clusters, candle groups, steady-mode-aware flames/mist, skeletons, webs and overhead bats frame the login. Input space remains clear. Source credits and CC BY 4.0 adaptation records are versioned; no dependency was added. See FOREST_BRIDGE_HANDOFF.md for the source walkthrough and exact replacements.

Final verification: **126/126 tests**; lint, typecheck, build, scoped formatting, hash and diff checks passed. **6/6 muted production browser groups** passed with no console/network issues. Final screenshots were inspected. Raw GLBs are absent from the root, raw sources/captures/profiles remain ignored, and no tracked ignored files were found. The Git-eligible tree is about 94.8 MB; largest file remains the required 8.77 MB pickup GLB. The user's intervening forest commit was preserved; Codex did not commit or push. Next action: review the prepared diff, then physical-device/short-landscape checks under LW-F002. Account service integration remains separate.

## Forest bridge login reveal - 2026-11-15

Removed the opening sound invitation; autoplay is attempted and blocked audio no longer stops the film. Removed the chain/rumble caption. The supplied bridge crosses a real floor opening; the figures follow its sampled deck profile. Camera descent begins slowly, accelerates and brakes at the decorated 13.2 m bottom. A physical timber board turns to reveal a perspective-projected HTML form; labels, password toggle, truthful account feedback, skip/replay, local entry and reduced motion remain. Older decorations are kept off the crossing. Raw supplied GLBs were moved into ignored asset-library; two prepared runtime assets total 993,492 bytes. Credits, license evidence and SHA-256 manifests are versioned. Creator pages returned 403; license identification comes from embedded CC BY 4.0 metadata. See FOREST_BRIDGE_HANDOFF.md and ASSET_LICENSES.md.

Checks complete: 126/126 tests on Node 22.23.4, lint, typecheck, production build, scoped formatting, GLB output hashes and diff checks passed. Final production browser acceptance passed six groups with no console/network errors: automatic startup without a sound card, stable dungeon/goblin/flame dressing, accelerating-and-braking camera/turn, real HTML interactions, reduced-motion form availability, portrait fit and local-entry cleanup. Final desktop, portrait and bridge captures were inspected. All isolated browser sessions closed. Evidence is in verification.local/forest-bridge/. The browser harness now waits for projected controls to become visible before Replay and explicitly selects no-preference for the film test. Preserve the earlier beach/street and forest-scare changes. Next action: target-device, short-landscape, Safari keyboard/autoplay and active-play performance checks under LW-F002; authentication remains disconnected.

## Street circulation and beach flow repair — 2026-11-15

Added weighted bases/support poles to all 18 beach shades. Short warning captions and moving camera targets replace long settled holds; pointing blends into animated reactions, crowds run during the wave reveal, and the fall camera blends immediately from gameplay. The warning takes roughly 12 seconds. Player-controlled evacuation, pause/focus safeguards, checkpoints and recoverable ending remain.

Street pedestrians now select passing steps within their pavement/crossing corridor instead of stopping permanently behind a blocker. The side with more room is preferred, nearby people retain clearance, and scene geometry validation rejects solid scenery. Crossing curb/traffic checks remain. Exact replacements are in [BEACH-FLOW-FIX.md](BEACH-FLOW-FIX.md).

Verification complete (Node 22.23.4): **124/124 tests**, `pnpm lint`, `pnpm typecheck`, production `npm run build`, scoped Prettier and `git diff --check` passed. Final beach refinements passed **nine muted browser groups** with no console/network errors; all 18 grounded supports were measured and two opposite views inspected. The final production street run passed **two browser groups** with no console/network errors: **all 45 sidewalk walkers moved more than 4 m in every sampled 30-second window after warmup across five simulated minutes with a stationary player**, and explicit pause preserved their positions. Street screenshot inspected. Evidence: `verification.local/street-motion/{report.json,street-motion.json,street-passing.png}`. Beach captures/motion/support measurements remain in `verification.local/beach-life/`; its latest report records the subsequent invalid street-fixture attempt, so do not treat that report as a fresh beach pass. The first street simulation caught a trapped walker; the backing-step regression and final simulation verify its correction. All isolated browser sessions closed. Initial sandbox EPERM worker/build failures were rerun with permission; development navigation races prompted production-preview verification.

Limits: dense-crowd target-device performance remains unaccepted; a render-only headless beach sample measured 244.8 ms mean and 2,757 draw calls, without a matched baseline. No hospital scene, checkpoint version change, commit or push. Next action: test pacing and active-play frame rate on target hardware (LW-F002).

Last updated: **2026-11-15**. Latest repair: **Street circulation and beach flow**, documented above. LW-S005 evidence remains below. Historical acceptance records follow. Latest completed task: **LW-S004 — Wave, panic, and blackout**, including the playable evacuation/recovery, expanded city/beach, licensed Porsche traffic, relaxed rigged locomotion and version-5 checkpoints. Automated browser acceptance passed **116/116 core checks**, plus two supporting calibration/view checks; repository tests passed **100/100**. Closeout refreshed repository checks, the **13/13** production flow and the asset/deployment audit. Hardware acceptance remains under **LW-F002**. The story continuation point is **after-blackout**; hospital awakening requires a separate task. Earlier task records retain their original verification environments.

Current UI task: **LW-UI001 — Cinematic Forest Login Experience**. Implementation and verification are recorded below. The supplied brief's S003/S004 assumptions are historical: S004 remains complete and no hospital scene is added.

## Repository hygiene — 2026-11-10

- [x] Expanded `.gitignore` to exclude the entire root `asset-library/`, case variants of `New Files/`, `Sign-login/`, coverage, tool caches, pnpm store, TypeScript build metadata and Windows desktop metadata. Existing dependency/build/log/environment/local-evidence exclusions remain.
- [x] Removed 51 previously tracked library files from Git's index using `git rm -r --cached -- asset-library`. All local library files remain on disk. This stages their removal from future repository snapshots; it does not erase earlier Git history.
- [x] Removed forest unit-test dependencies on local library PCM and preparation records. A small checked-in soundtrack metadata fixture verifies deployed MP3 bytes/hash, complete cue timings, explicit voices and shared scare timing. Actual decoded audio output remains covered by the existing browser runner; offline PCM energy checks are historical evidence, not fresh-clone requirements.
- [x] Verified ignore rules for all requested directories, no tracked library files remain, local library files still exist, and runtime assets plus the lockfile remain included. Reviewed the configuration diff. No gameplay/runtime logic changed.
- [x] Verification: `pnpm test` **109/109 passed**, `pnpm lint`, `pnpm typecheck` and `npm run build` passed using Node 22.23.4. Scoped Prettier and staged/unstaged `git diff --check` passed. Browser checks were not repeated because runtime behavior did not change.

Next action: commit the ignore rules and staged library removals together when ready. If removing already-pushed large files from Git history is wanted, scope that separately; this change affects future snapshots only. Continue LW-UI001 manual acceptance as recorded below.

## Documentation consistency review — 2026-11-10

- [x] Cross-checked the current fixes and implemented story against EPISODE_01, GAME_DESIGN, ARCHITECTURE, AGENT_CONTEXT and this tracker. Added the forest presentation's narrative beats and explicit noncanonical-identity/checkpoint boundaries to the story guide, plus the verified café doorway correction.
- [x] Corrected stale Launch-button, full-preload-before-forest and 100-test descriptions in current design/architecture sections. Earlier dated acceptance records remain historical. The implemented canonical route still ends at recoverable blackout; hospital and Kiroween continuation remain planned.
- [x] Documentation-only validation: scoped Prettier and `git diff --check` passed; no runtime checks were repeated. Existing 109-test/22-browser evidence and outstanding audible/acting/physical-device checks remain clearly distinguished.

Next action: perform the outstanding manual LW-UI001/LW-F002 review; no additional story scene is authorized by this documentation review.

## Project checklist

Checked items have working implementations and verification recorded below. Physical-device acceptance is tracked separately in LW-F002.

### Project foundation

- [x] Install Node.js and pnpm — verified with supported Node **22.23.4** / pnpm **10.32.1** in LW-A003.
- [x] Generate the PlayCanvas third-person starter.
- [x] Verify build and browser preview.
- [x] Set up Git and `AGENTS.md`.
- [x] Create basic test environment.

### Core game systems

- [x] Player movement and camera.
- [x] Interactions.
- [x] NPC dialogue — reusable branching guide conversation, verified in LW-C001.
- [x] Quest tracking — data-driven guide/signal-box quest, verified in LW-C002.
- [x] Inventory and clue journal — unique signal-box note and readable journal, verified in LW-C003.
- [x] Scene transition and save system — validated foundation checkpoints and scene replacement, verified in LW-C004.

### Episode 1 — Story

- [ ] Coffee shop and TV broadcast — opening flow prototyped in the foundation under LW-S001; dedicated scene/transition remain.
    - [x] Opening prototype acceptance — source dialogue, belongings, optional conversations, friend/exit objective, checkpoint migration.
    - [x] Imported café dressing — ten supplied models, calibrated furniture, warm lighting, asset catalog, and shipped credits under LW-A002.
    - [x] Cinematic café and animated cast — 28 prepared props, nine rig variants, four table-centered fans, reporter playback, music, and reader-paced camera/dialogue under LW-A003.
    - [x] Open street — shops/houses, walking pedestrians, suited commuters, sun umbrellas, traffic, drivers, and native batching under LW-A003.
    - [x] Halloween identity — pumpkin/bat/web wordmark, pumpkin favicon, and black branded startup screen.
- [x] Guided street and beach entry — lessons, pedestrian directions, solid companion, entrance, officer, passes, queue, and recoverable arrival verified under LW-S002.
- [x] Beach exploration — both characters, white sand, umbrellas, loungers, swimwear-clad beachgoers/swimmers, chilled drinks, free-order discoveries and ambience verified under LW-S003.
- [x] Wave and evacuation — retreat, fleeing birds, pointing crowds, wave reveal, playable evacuation, separation, fall, blinking blackout, and recoverable black ending under LW-S004.
- [x] Expanded city/beach and relaxed locomotion — open beach access/shoreline, larger populations, licensed Porsche traffic and speed-matched rigged movement under LW-S004.

Episode 1 ends at the recoverable after-blackout screen. The hospital, Kiroween City and the closing transmission moved to Episode 2 on 2026-11-18 (see [EPISODE_02_STORY_DRAFT.md](EPISODE_02_STORY_DRAFT.md)).

### Episode 2 — Story and South Ward prototype

Scope revised 2026-11-19: six streamed zone scenes (each at most the proven 320 × 240 m), about 0.25–0.3 km² walkable in total, ten clues and 90–150 minutes. Only the South Ward interior prototype exists. Build order remains gated by the measured two-zone slice.

- [x] Narrative proposal — [EPISODE_02_STORY_DRAFT.md](EPISODE_02_STORY_DRAFT.md); proposal, not canon.
- [ ] Writing pass — complementary 017/018 perspectives, private mystery timeline, clue text derived from it, zone/route plan with measured travel times.
- [x] South Ward interior prototype — after-blackout handoff, Clues 01–03, breaker/service-exit puzzle and separate version-1 checkpoint. Story-fidelity and physical-device limits remain above.
- [ ] Feasibility slice — South Ward interior plus Lantern Hub measured for frame time, memory and load time on a representative phone and laptop. Gate for all later zones.
- [ ] Hospital awakening and investigation — prototype starts standing; sit-up, recovered belongings/flashlight and grounds remain.
- [ ] Kiroween City quests (four) and Clues 04–10 across the remaining zones.
- [ ] Episode-ending transmission (North Gate lead).
- [x] Episode 2 checkpoint boundary — separate versioned snapshot under `last-wave.episode2.checkpoint`; Episode One version 5 is unchanged.

### Entry experience

- [ ] LW-UI001 — Cinematic forest login: automatic voiced entrance, richer scene, synchronized bat scare and doorway fix passed automated acceptance; audible/acting review and physical-device checks remain.

### Social game foundation

These live in a separate real-time service (Colyseus) that the browser game reaches through a typed adapter, like the optional account adapter. None is implemented. The single-player Episode 2 route must stay completable without it.

- [ ] Two-player Colyseus prototype.
- [ ] Matchmaking and reconnect.
- [ ] Shared cooperative mission.
- [ ] Chat, report and block controls.
- [ ] Preference-driven event proof.

### Persistent backend

The browser game holds no secrets and no database access; local checkpoints remain the offline fallback. Accounts and per-episode progression run on Supabase Auth plus an RLS-protected Postgres table; the separate NestJS service is optional and owns room snapshots and TURN credentials only. Tracked in `.kiro/specs/online-accounts-and-backend/tasks.md`.

- [x] Player accounts, sign-in and registration (`src/networking/OnlineAccount.ts`, Supabase Auth REST).
- [x] Owner-scoped Episode 1 and Episode 2 checkpoint persistence (`supabase/migrations/202612010001_player_checkpoints.sql`, local-first ordering in `src/core/Game.ts`).
- [x] Optional backend bridge for room snapshots and ICE credentials (`server/WardApi.mjs`).
- [ ] Hosted Supabase project configured, migration applied, live registration and cross-device restore verified.
- [ ] Approved preference storage.
- [ ] Deployment and monitoring.

## LW-F001 — Establish the gameplay foundation

| Field      | Value                                                                        |
| ---------- | ---------------------------------------------------------------------------- |
| Owner      | Lead game engineering                                                        |
| Priority   | P0                                                                           |
| Dependency | Official PlayCanvas third-person starter                                     |
| Status     | Complete; automated browser acceptance passed                                |
| Scope      | One local test area, player, camera, collisions, stationary NPC, interaction |

### Completed implementation

- [x] Inspected all source/configuration files, installed PlayCanvas 2.23.3 controller and declarations, project rules, and design documents.
- [x] Confirmed starter build, lint, type-check, and desktop walking/sprinting/stopping baseline.
- [x] Established `core/`, `player/`, `systems/`, `scenes/`, `ui/`, `data/`, and reserved episode/networking directories.
- [x] Reserved all six `public/assets/` categories; documented asset provenance requirements.
- [x] Extracted native AppBase bootstrap, Ammo loading, single-scene ownership, camera configuration, character geometry, and procedural animation.
- [x] Preserved the stock controller, jump, zoom, input mappings, and the starter's nine-point ledge grounding correction.
- [x] Added four perimeter walls around the starter's ground, rotated blocks, trees, log, and stump.
- [x] Added a stationary purple guide with a static collider.
- [x] Added an amber signal box with distance/line-of-sight interaction selection.
- [x] Added **Press E to Interact**, a four-second confirmation message, a touch/click action, and reset control.
- [x] Added resource/listener cleanup for scene reset and application teardown.
- [x] Added loading/failure feedback and Last Wave page/HUD labels.
- [x] Recorded architecture and continuation instructions.

### Verification record

Baseline (before restructuring): `pnpm build`, `pnpm lint`, and `pnpm typecheck` passed. Chrome with actual keyboard input measured approximately 5 m/s walking and 7.6 m/s sprinting, then stopped on release.

Final checks on **2026-11-04**, including a fresh build after the physics startup-order correction:

- `pnpm build` — passed; deployable output generated in `dist/`.
- `pnpm lint` — passed.
- `pnpm typecheck` — passed.
- `pnpm exec prettier --check src docs README.md index.html public/assets` — passed for the foundation implementation and documentation.
- `pnpm fmt` — remaining failures are pre-existing formatting in `AGENTS.md` and `pnpm-lock.yaml`.
- `git -c core.safecrlf=false diff --check -- . ':!AGENTS.md'` — passed. The full `git diff --check` reports only pre-existing trailing whitespace/end-of-file spacing in `AGENTS.md`. Reviewed the tracked diff and all new source/documentation files.

**Browser acceptance:** 32 development checks and **34 production checks passed**, using headless Chrome **156.0.8078.79** on Windows through CDP. Input checks dispatch browser keyboard, mouse, and touch events; controlled teleports place the player for ledge/collision cases. Runtime inspection uses the Engine devtools hook.

- Startup loaded the local Ammo runtime, created the physics world, and grounded the player at Y≈1. All 19 rigid-body roots have unit scale.
- All WASD directions stop on release; diagonals are normalized. Production walking speed was **4.98 m/s**, sprint **7.64 m/s**, and **5.04 m/s** after releasing Shift. Procedural limb animation ran while moving.
- Ground jumping, landing, and jumping with the player's center beyond a block ledge passed.
- Sprint collision passed against all four walls, a block, a tree trunk, the log, stump, signal box, and NPC.
- Mouse orbit/pitch, camera-relative movement, wheel zoom, camera wall avoidance, and recovery passed.
- Walking into range displayed **Press E to Interact**; E displayed **Signal box checked. The interaction is working.** The message expired after four seconds. Out-of-range input, key repeat, solid occlusion, disabled targets, and leaving range behaved correctly.
- Repeated reset retained one scene root, 19 bodies, one stationary NPC, and one HUD while clearing interaction state.
- Resize from 1280×800 to 900×500 updated canvas resolution. Emulated 390×844 touch layout, left-drag movement, and tap interaction passed.
- Direct `app.destroy()` removed the scene, HUD, interaction callbacks/targets, keyboard, pointer lock, graphics device, and devtools registration. Subsequent resize/key input produced no errors.
- Desktop and mobile console/network checks were recorded separately: **no warnings, exceptions, shader errors, failed requests, or HTTP errors**. Desktop, prompt, confirmation, and mobile screenshots were visually inspected.

Production was served with:

```powershell
pnpm exec vite preview --host 127.0.0.1 --port 4178 --strictPort
```

The local verification command, with an isolated Chrome CDP session on port 9223, was:

```powershell
$env:GAME_URL = 'http://127.0.0.1:4178/'
$env:VERIFY_PREFIX = 'last-wave-production'
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-verify.mjs"
```

Workspace-local evidence is in `C:\Users\HP\AppData\Local\Temp\opencode\`: `last-wave-verification.json` (development), `last-wave-production-verification.json`, and `last-wave-production-{desktop,prompt,interaction,mobile}.png`. The CDP helper and verification script are also there. The manual route below is the portable acceptance procedure for a fresh clone.

### Files and decisions

- Bootstrap and lifecycle: `index.html`, `src/main.ts`, `src/core/{Game,SceneManager,AssetManager}.ts`.
- Player foundation: `src/player/{PlayerController,CameraController,PlayerAnimation,CharacterModel}.ts` and `src/scripts.d.ts`. These replace the responsibilities of `src/controller.ts`.
- Gameplay and presentation: `src/scenes/FoundationScene.ts`, `src/data/foundation.ts`, `src/systems/InteractionSystem.ts`, `src/ui/GameHud.ts`, and `src/ui/game.css` (replaces `src/starter.css`).
- Structure and handoff: six `public/assets/` category placeholders and asset notes; scope READMEs under `src/systems/`, `src/networking/`, and `src/episodes/episode-01/`; `README.md` and the five Markdown documents under `docs/`. The previously empty `docs/TASKS.MD` became this task tracker.
- Key decisions: retain the shipped controller and ledge shim, configure its camera through a player adapter, keep physical roots unscaled, own scene resources under one resettable root, and publish typed interaction state to a DOM HUD. `app.start()` precedes scene construction because it installs the Ammo world. Full rationale and extension points are in [ARCHITECTURE.md](ARCHITECTURE.md).
- Existing worktree items on entry included the project-specific `AGENTS.md`, React additions in `package.json`/`pnpm-lock.yaml`, and both original design DOCX files. This task added no dependencies.

### Limitations

- Physical mobile devices, physical gamepads, and Firefox/Safari have not been tested. Touch automation covered movement and interaction; right-drag look, farther-drag sprint, and double-tap jump still need hardware acceptance. Hardware performance budgets are unmeasured.
- Application teardown was invoked directly; the Vite HMR trigger and startup-error display were code-reviewed rather than fault-injected.
- Commands ran with Node **22.20.0** and pnpm **10.32.1**. pnpm warns because the project declares Node **≥22.23.2**; build/lint/type-check nevertheless passed. Use the declared Node version for the next verification run.
- Foundation verification recorded pre-existing `AGENTS.md` and lockfile formatting findings; LW-C001 resolves the `AGENTS.md` findings.

### Manual acceptance route

1. Run `pnpm install`, then `pnpm dev`; click the scene to capture the mouse.
2. Try all WASD directions, diagonals, Shift press/release, mouse orbit, scroll zoom, and Space jump. Movement follows camera yaw.
3. Walk/sprint into the blocks, perimeter walls, tree trunks, NPC, and signal box. Jump onto the stump/log/blocks and jump again near a ledge.
4. Orbit near a wall or tree; check the camera contracts and recovers without losing the player.
5. Approach the amber box at `(1.8, 0.6, -3.5)`. The purple guide stands behind it at `(1.8, 1, -5.5)`.
6. Within 2.3 m of the box's center, with a clear solid-geometry sightline, confirm **Press E to Interact**. Press E; expect **Signal box checked. The interaction is working.**
7. Leave range: prompt disappears. The message expires after four seconds of game time. E outside range has no effect; holding E must not continuously refresh the message.
8. Press Esc, click **Reset test area**, and repeat. Confirm one player, one NPC, one box, and one HUD remain.
9. Resize the window. On a touch device, use the starter's left/right drag gestures and **Tap to Interact**.
10. Check the browser console for errors and missing assets. Backquote opens the dev-only PlayCanvas Inspector; F9 pauses, F10 steps.

## Handoff

- Start with [ARCHITECTURE.md](ARCHITECTURE.md) and the acceptance route above.
- Scene positions and interaction copy/radius: `src/data/foundation.ts`.
- Scene geometry/materials: `src/scenes/FoundationScene.ts`.
- Movement and ledge fix: `src/player/PlayerController.ts`; camera tuning: `src/player/CameraController.ts`.
- Interaction rules: `src/systems/InteractionSystem.ts`; conversations: `src/systems/DialogueSystem.ts` and `src/data/dialogues.ts`; quest rules/data: `src/systems/QuestSystem.ts` and `src/data/quests.ts`; inventory rules/data: `src/systems/InventorySystem.ts` and `src/data/items.ts`; DOM presentation: `src/ui/`.
- A scene reset is the reference teardown path. Recheck it whenever adding scripts, callbacks, materials, or assets.
- LW-C004 adds manual local checkpoints and validated scene replacement in the foundation area; its acceptance record is below. Physical-device acceptance continues under LW-F002; record OS/browser, gesture results, persistence behavior, and frame-time observations there.

## LW-F002 — Hardware acceptance

Status: **Supported-Node verification complete; hardware checks pending**. Owner: **Next contributor**. Dependency: **LW-F001**.

- [x] Repeat build, lint, and type-check using Node ≥22.23.2 — all passed on **2026-11-06** with portable Node **22.23.4** / pnpm **10.32.1**, including the final LW-A003 shop-sign correction. All **62 tests** also passed; the full acceptance record is under LW-A003.
- [ ] Run the acceptance route on physical desktop/mobile browsers; verify touch look, sprint, jump, and interaction.
- [ ] Check the preserved gamepad mappings, low-frame-rate movement, and representative-device performance.
- [ ] Record device/browser versions, outcomes, and any concrete follow-up fixes here.

Use the LW-S004 manual route below, including earlier launch/media gates, lessons, admission and discoveries. Record physical-device audio, controls and performance for the expanded world and evacuation. Prepend the portable Node directory documented there to PATH; the workspace's default Node installation has not been upgraded.

## LW-C001 — Reusable NPC dialogue

Owner: **Lead game engineering**. Priority: **P1**. Dependency: **LW-F001**. Status: **Complete; automated browser acceptance passed**.

### Completed implementation

- [x] Reconciled the supplied project checklist with the existing implementation and foundation evidence.
- [x] Added typed, authored dialogue nodes and choices, with stable IDs, branching, return paths, and explicit endings.
- [x] Added an engine-independent `DialogueSystem` with one active conversation, stale-choice rejection, graph validation, and cleanup.
- [x] Made the existing purple guide an interaction target using the same distance, nearest-target, and solid-sightline rules as the signal box.
- [x] Extended interaction outcomes to support a timed message or a callback; scene composition connects the guide callback to dialogue.
- [x] Added a native modal dialogue panel with speaker text, response buttons, keyboard focus, Escape/end controls, and touch layout.
- [x] Suspended movement/camera and additional interactions during dialogue, stopped horizontal momentum, and released pointer lock. Closing returns focus to the canvas; clicking the scene resumes desktop input.
- [x] Added scene-reset and application-teardown handling for active conversations.
- [x] Added seven dependency-free Node tests and the `pnpm test` command.

### Files and decisions

- State and authored content: `src/systems/DialogueSystem.ts`, `src/data/dialogues.ts`, and `src/data/foundation.ts`.
- Integration: `src/systems/InteractionSystem.ts`, `src/scenes/FoundationScene.ts`, `src/player/PlayerController.ts`, and `src/core/Game.ts`.
- Presentation: `src/ui/DialoguePanel.ts`, `src/ui/GameHud.ts`, and `src/ui/game.css`.
- Tests/tooling: `tests/dialogue.test.mjs` and the `test` script in `package.json`.
- Documentation: this checklist/task record, `AGENTS.md`, `README.md`, `docs/ARCHITECTURE.md`, `docs/AGENT_CONTEXT.md`, `docs/GAME_DESIGN.md`, and `src/systems/README.md`.
- The installed Engine has no authored dialogue runner. The new state model is plain TypeScript because it needs neither entities nor frame updates; the scene owns it, and the application coordinates input and UI. The shipped controller uses its public `enabled` property for modal suspension. Detailed contracts are in [ARCHITECTURE.md](ARCHITECTURE.md).

### Verification record

- `pnpm test` — **7/7 passed**: branching/return paths, exclusive opening, stale/unknown choices, endings/cancellation/reopening, missing start nodes, broken links/duplicate choice IDs, and teardown.
- `pnpm build`, `pnpm lint`, and `pnpm typecheck` — passed.
- `pnpm exec prettier --check src tests docs README.md AGENTS.md index.html package.json public/assets` — passed for the implementation and updated documentation.
- Production foundation regression — **34/34 browser checks passed** against the new build, including movement/sprint, collision, ledge jumping, camera, signal-box interaction, reset, teardown, and emulated touch.
- Dialogue acceptance — **14/14 browser checks passed** in headless Chrome **156.0.8078.79**: nearest-target selection and E-to-talk, keyboard/mouse branches, return/end paths, Escape and explicit close, focus and pointer-lock handoff, suspended controls/repeated E, and movement resumption.
- Three reset-callback invocations during open conversations retained one scene, 19 bodies, one HUD, and one closed dialogue panel. Application teardown while dialogue was open also passed.
- Emulated touch at 390×844 verified tap-to-talk, choices, ≥44 px targets, closing, and resumed movement. The 844×390 landscape panel stayed within the viewport and scrolled. Desktop, branch, mobile, and landscape screenshots were visually inspected.
- Desktop and mobile console/network results were captured separately: **no warnings, exceptions, shader failures, missing assets, or HTTP errors**.
- `git -c core.safecrlf=false diff --check` — passed. Reviewed the changed code, documentation, and worktree diff.
- `pnpm fmt` — the remaining finding is pre-existing formatting in `pnpm-lock.yaml`. `AGENTS.md` was formatted while updating its milestone/handoff instructions.

Local browser commands (production preview on port 4178; isolated Chrome CDP on port 9223):

```powershell
$env:GAME_URL = 'http://127.0.0.1:4178/'
$env:VERIFY_PREFIX = 'last-wave-dialogue-regression'
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-verify.mjs"
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-dialogue-verify.mjs"
```

Local evidence is under `C:\Users\HP\AppData\Local\Temp\opencode\`: `last-wave-dialogue-regression-verification.json`, `last-wave-dialogue-verification.json`, and `last-wave-dialogue-{desktop,branch,mobile,landscape}.png`. For a fresh clone, run `pnpm test` and the manual route below.

### Manual dialogue acceptance

1. Start `pnpm dev`. Walk beside the purple guide until the target label reads **Guide**, then press E.
2. Confirm the mouse is released, the conversation has focus, and movement/camera and the world-interaction prompt are suspended.
3. Use Tab/Enter or click **How do I move around?**. Read the response, go back, and choose **What should I investigate?**.
4. End via a goodbye response, **End conversation**, and Escape on separate attempts. Each new conversation begins at the greeting. Click the scene afterward and check movement/sprint/stop and the signal-box interaction.
5. Release movement keys while the conversation is open; confirm closing it does not leave movement stuck. Reset the test area and repeat.
6. On touch devices, tap to talk, choose a response, and end the conversation. Check portrait and short landscape layouts and resume left-drag movement.
7. Check the console and repeat in the production preview (`pnpm build`, then `pnpm start`).

### Remaining follow-up

- Physical devices, gamepads, other browser engines, and hardware performance remain under LW-F002.
- Guide content is a foundation tutorial. LW-C002 connects the stable dialogue/choice IDs to quest progress; the source story documents still own Episode 1 narrative.
- The local Node version remains below the declared minimum; see LW-F002. Dependency versions and the existing lockfile have not been changed.

## LW-C002 — Data-driven quest tracking

Owner: **Lead game engineering**. Priority: **P1**. Dependency: **LW-C001**. Status: **Complete; automated browser acceptance passed**.

### Completed implementation

- [x] Added typed quest definitions and an engine-independent `QuestSystem` for ordered, one-shot objectives with inactive/active/completed progress.
- [x] Authored **Signal check**: accept the guide's request → inspect the signal box → explicitly report back.
- [x] Added validated dialogue-choice and interaction-ID notifications; scene composition routes them into the quest model.
- [x] Added guide offer, inspection reminder, report opportunity, and completed responses selected from quest progress. Movement help and conversation cancellation remain available.
- [x] Added a responsive quest tracker with title, status, current objective, progress counts, persistent completion feedback, and polite live announcements.
- [x] Ignored duplicate, early, unrelated, and post-completion events without buffering progress or publishing extra changes.
- [x] Added definition validation for empty objectives, duplicate IDs, and duplicate required events.
- [x] Reset quest progress with scene replacement and released event/UI subscribers on destruction. Destroyed models reject retained callbacks.
- [x] Added eleven quest/integration tests and one dialogue-event test; the full suite now has nineteen tests.
- [x] Completed quest acceptance and foundation/dialogue regression, reviewed screenshots, and recorded the LW-C003 handoff.

### Files and decisions

- Quest rules and authored data: `src/systems/QuestSystem.ts`, `src/data/quests.ts`.
- Event boundaries: `src/systems/DialogueSystem.ts` (`onChoice`) and `src/systems/InteractionSystem.ts` (`onInteract`). These systems publish validated IDs and do not import quest rules.
- Composition and lifetime: `src/scenes/FoundationScene.ts` owns dialogue/quest models, selects guide content, and binds events; `src/core/Game.ts` binds state to the HUD.
- Presentation/content: `src/ui/GameHud.ts`, `src/ui/game.css`, and `src/data/dialogues.ts`.
- Verification: `tests/quest.test.mjs` and `tests/dialogue.test.mjs`; existing `pnpm test` covers both without new dependencies.
- Documentation/handoff: `docs/TASKS.md`, `docs/ARCHITECTURE.md`, `docs/AGENT_CONTEXT.md`, `docs/GAME_DESIGN.md`, `README.md`, `AGENTS.md`, and `src/systems/README.md`.
- Definitions contain an ordered objective list. The first objective's event activates the quest; only the current objective can advance. The current feature needs one quest per instance and unique event requirements. [ARCHITECTURE.md](ARCHITECTURE.md) records the state/event contract and exact IDs.

### Verification record

Finalized on **2026-11-04**. The previous session completed the production browser suites below; this continuation reviewed their saved results and screenshots and reran the repository checks.

- `pnpm test` — **19/19 passed**: eight dialogue tests and eleven quest/integration tests. Coverage includes matching all event IDs, activation, ordering, duplicates, completion, reset, instance isolation, different authored data, invalid definitions, destroyed callbacks, declining/cancelling, and the authored guide/box flow.
- `pnpm build`, `pnpm lint`, and `pnpm typecheck` — passed.
- Production foundation regression — **34/34 browser checks passed**, including movement, camera, collision, interactions, reset, teardown, and emulated touch.
- Quest acceptance — **18/18 browser checks passed** in headless Chrome **156.0.8078.79**. Verified available → accepted → inspected → explicitly reported progress, reminders, persistent completion feedback, early/duplicate actions, cancellation/declining, and range/occlusion/disabled/paused interaction gates.
- Dialogue regression — **14/14 browser checks passed**, including keyboard/mouse branching, focus and pointer-lock handoff, suspended controls, resumed movement, reset, teardown, and emulated touch.
- Quest resets after acceptance, inspection, and completion returned to 0/3. Reset during dialogue restored controls and one usable scene; retained old interaction callbacks could not affect the new quest. Application teardown released the UI/subscribers, and reload started fresh progress.
- Emulated **390×844 portrait** and **844×390 landscape** touch flows completed the quest with readable, non-overlapping HUD panels and ≥44 px dialogue controls. Available, accepted, return-objective, completed, portrait, and landscape screenshots were visually inspected.
- Desktop and mobile runs recorded **no console, shader, asset, or network errors**.
- `pnpm exec prettier --check src tests docs README.md AGENTS.md index.html package.json public/assets` — passed after completing the README/architecture table formatting.
- `pnpm fmt` — the remaining finding is pre-existing formatting in `pnpm-lock.yaml`.
- `git -c core.safecrlf=false diff --check` — passed. Reviewed the implementation, new quest files/tests, and documentation diff.

Local browser commands (production preview on port 4178; isolated Chrome CDP on port 9223):

```powershell
pnpm exec vite preview --host 127.0.0.1 --port 4178 --strictPort
```

In another terminal:

```powershell
$env:GAME_URL = 'http://127.0.0.1:4178/'
$env:VERIFY_PREFIX = 'last-wave-quest-foundation'
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-verify.mjs"
$env:VERIFY_PREFIX = 'last-wave-quest'
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-quest-verify.mjs"
$env:VERIFY_PREFIX = 'last-wave-quest-dialogue'
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-dialogue-verify.mjs"
```

Retained evidence is under `C:\Users\HP\AppData\Local\Temp\opencode\`: `last-wave-quest-foundation-verification.json`, `last-wave-quest-verification.json`, `last-wave-quest-dialogue-verification.json`, and their corresponding PNG screenshots. These are workspace-local artifacts; the manual route below is the portable acceptance procedure for a fresh clone.

### Manual quest acceptance

1. Start the game and confirm **Signal check**, **Quest available**, and **0 / 3 objectives complete**.
2. Check the signal box before accepting. The normal interaction message appears, but the quest remains 0/3.
3. Talk to the guide, choose **What should I investigate?**, then cancel or choose **Maybe later**. Progress remains 0/3.
4. Reopen the offer and choose **I will check the signal box.** Confirm active progress at 1/3 and **Check the amber signal box**. Close with **On my way.**
5. Revisit the guide before inspection. Confirm a reminder and no report choice. Move out of range and verify E cannot advance progress.
6. Inspect the signal box. Confirm 2/3 and **Return to the guide and report what you found**. Repeat the interaction and wait for its timed message to expire; progress stays 2/3.
7. Talk to the guide. Opening/cancelling alone must not finish the quest. Choose **I checked the signal box.** Confirm **Quest complete**, 3/3, acknowledgement dialogue, and persistent completion feedback.
8. Revisit both targets; completion must not restart or advance. Use **Reset test area** and confirm fresh 0/3 progress and working controls. Repeat after accepting and after inspecting.
9. Repeat using touch input in portrait and landscape. Confirm readable, non-overlapping HUD panels and resumed movement after each conversation.
10. Reload and confirm fresh progress. Check the console and repeat against `pnpm build` + `pnpm start`.

### Limitations and continuation

- This milestone initially kept progress scene-local. LW-C004 below adds manual checkpoint persistence and restoration.
- Physical devices, gamepads, Firefox/Safari, and hardware performance acceptance remain in LW-F002. Commands still use Node 22.20.0 against the declared ≥22.23.2 minimum; version alignment remains open.
- Follow-up LW-C003, inventory and clue journal in the existing test area, is complete below.

## LW-C003 — Inventory and clue journal

Owner: **Lead game engineering**. Priority: **P1**. Dependency: **LW-C002**. Status: **Complete; automated browser acceptance passed**.

### Completed implementation

- [x] Added typed item definitions and a scene-owned, engine-independent inventory with unique IDs and copied snapshots.
- [x] Connected eligible signal-box interactions to one `signal-box-note`; acquisition works before or after quest acceptance and reporting retains the clue.
- [x] Rejected unknown/duplicate pickups without publishing changes; validated catalog IDs and isolated definitions/state from external mutation.
- [x] Added a HUD clue count and acquisition notice plus an empty/populated journal with readable titles, sources, and full note text.
- [x] Added J/HUD opening, J/Escape/button closing, native modal focus, and shared dialogue/journal control suspension with pointer-lock handoff.
- [x] Cleared inventory and journal state on reset/reload; released subscribers and rejected retained acquisition callbacks on destruction.
- [x] Added seven inventory tests and adjusted short-viewport prompt spacing to prevent a 640×360 HUD overlap while retaining ≥44 px buttons.
- [x] Verified pickup, duplicate events, journal opening/closing, reset, desktop/touch behavior, and existing gameplay; updated architecture and handoff.

### Files and decisions

- Item rules/content: `src/systems/InventorySystem.ts`, `src/data/items.ts`.
- Scene acquisition/lifetime: `src/scenes/FoundationScene.ts`; the scene routes the already-validated interaction ID to both quest progress and inventory acquisition.
- Application coordination: `src/core/Game.ts`; journal visibility is UI state, and `syncControls()` coordinates both modal surfaces.
- Presentation: `src/ui/JournalPanel.ts`, `src/ui/GameHud.ts`, `src/ui/game.css`.
- Tests: `tests/inventory.test.mjs`, using the existing dependency-free `pnpm test` command.
- Documentation: `AGENTS.md`, `README.md`, `docs/{TASKS,ARCHITECTURE,AGENT_CONTEXT,GAME_DESIGN}.md`, and `src/systems/README.md`.
- Inventory acquisition is independent of quest ordering: early inspection collects the note but still requires inspection after acceptance to advance the quest. Closing the journal preserves items; reporting does not consume them. The maintenance note is foundation tutorial content. Detailed contracts are in [ARCHITECTURE.md](ARCHITECTURE.md).

### Verification record

Completed on **2026-11-04** against the production preview at `http://127.0.0.1:4178/`, using headless Chrome **156.0.8078.79** on Windows through CDP.

- `pnpm test` — **26/26 passed**: eight dialogue, eleven quest/integration, and seven inventory tests. Inventory coverage includes unknown IDs, duplicate pickups, acquisition order, same-title/different-ID items, snapshot/catalog isolation, reset/reacquisition, catalog validation, and teardown.
- `pnpm build`, `pnpm lint`, and `pnpm typecheck` — passed, including a fresh run after the compact-layout correction.
- Feature regressions — foundation **34/34**, quest **18/18**, and dialogue **14/14 browser checks passed**. Movement, camera, collision, interactions, quest ordering, branching dialogue, reset, teardown, and emulated touch remained usable.
- Inventory/journal acceptance — **23/23 browser checks passed** after rebuilding the compact-layout correction; **89 browser checks** passed across the four suites.
- Verified empty/populated journal state, J/HUD opening, J/Escape/Enter/button closing, native focus, pointer-lock release/resumption, stopped momentum, and suspended movement/sprint/camera/zoom/interactions. Dialogue and journal could not overlap or release each other's controls.
- Verified range, occlusion, disabled-target, pause, and suspension gates; one eligible pickup; repeated/held input; persistent clue feedback; complete authored text; acquisition before/after quest acceptance; and retention after reporting. A DOM mutation observer confirmed duplicates did not repeat the acquisition announcement.
- Three reset-callback invocations with a populated journal open retained one scene, 19 bodies, one HUD, and one journal/dialogue panel. Old interaction callbacks were released and could not acquire into the new scene; each reset allowed one fresh pickup. The open-modal reset check invokes the existing HUD callback programmatically because native modal UI makes the background inert. Normal click/tap reset was also verified.
- Reload returned fresh inventory/quest state. Direct application teardown with the populated journal open removed UI, scene state, input, and retained callbacks without errors.
- Emulated touch passed at **390×844**, **844×390**, **360×640**, **320×568**, and **640×360**. Checked ≥44 px controls, readable non-overlapping HUD panels, contained journal text, touch scrolling in short viewports, tap acquisition, and resumed/stopped movement. Desktop empty/populated journals and portrait/landscape HUD/journal screenshots were visually inspected.
- Desktop and mobile inventory runs independently recorded **no console, shader, asset, or network warnings/errors**. The regression suites also passed their browser-error checks.
- `pnpm exec prettier --check src tests docs README.md AGENTS.md index.html package.json public/assets` — passed.
- `pnpm fmt` — the remaining finding is pre-existing formatting in `pnpm-lock.yaml`.
- `git -c core.safecrlf=false diff --check` — passed. Reviewed the implementation, new item/model/panel/tests, and documentation diff.

Local commands (production preview on port 4178; isolated Chrome CDP on port 9223). Run browser scripts sequentially because they share a page:

```powershell
$env:GAME_URL = 'http://127.0.0.1:4178/'
$env:VERIFY_PREFIX = 'last-wave-inventory-foundation'
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-verify.mjs"
$env:VERIFY_PREFIX = 'last-wave-inventory-quest'
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-quest-verify.mjs"
$env:VERIFY_PREFIX = 'last-wave-inventory-dialogue'
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-dialogue-verify.mjs"
$env:VERIFY_PREFIX = 'last-wave-inventory'
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-inventory-verify.mjs"
```

Workspace-local evidence is under `C:\Users\HP\AppData\Local\Temp\opencode\`: `last-wave-inventory-verification.json`, `last-wave-inventory-{foundation,quest,dialogue}-verification.json`, and the screenshots listed in each report. The helper and scripts are local artifacts; use the manual route below on a fresh clone.

### Manual inventory/journal acceptance

1. Start `pnpm dev`. Open **Clue journal** or press J; confirm **0 clues collected** and the empty-state hint.
2. Close using J, Escape, and **Close journal** on separate attempts. Confirm canvas focus returns and clicking the scene resumes movement/camera input.
3. Approach the amber signal box and press E or tap the interaction button. Confirm **Clue collected: Signal box note** and **Clue journal (1)**.
4. Open the journal and read the title, **Found at: Amber signal box**, and complete maintenance note. Reopen it and confirm the same single entry.
5. Repeat the box interaction and hold E. The clue count remains one; the timed interaction message can expire while the collected clue remains available.
6. Collect before accepting the guide's quest, then accept. Quest progress starts at 1/3; inspect again to reach 2/3 and report to reach 3/3. The journal retains one clue throughout.
7. Open the journal while moving and release movement keys. Confirm movement/camera/world actions are suspended and resume cleanly after closing. While talking to the guide, J must not open a second modal.
8. Close the journal and use **Reset test area**. Confirm zero clues and a fresh quest, then reacquire the note once. Reload and confirm fresh state again.
9. Repeat with touch in portrait and short landscape layouts. Check readable text, scrolling when needed, ≥44 px controls, and no HUD/prompt overlap.
10. Check the console and repeat against `pnpm build` + `pnpm start`.

### Limitations and continuation

- This milestone initially kept inventory and quest progress scene-local. LW-C004 below adds manual checkpoint persistence and restoration.
- Physical devices, gamepads, Firefox/Safari, and hardware performance remain under LW-F002. Touch acceptance used browser emulation.
- Commands used Node **22.20.0** and pnpm **10.32.1**; the declared Node **≥22.23.2** requirement still needs alignment under LW-F002.
- Follow-up **LW-C004 — scene transition and save system** is complete below, using the existing foundation test area.

## LW-C004 — Scene transition and save system

Owner: **Lead game engineering**. Priority: **P1**. Dependency: **LW-C003**. Status: **Complete; automated browser acceptance passed**.

### Completed implementation

- [x] Defined a version-1 checkpoint with timestamp, scene identity, player position, completed objective IDs, and acquired clue IDs.
- [x] Added validation/copying for envelopes, ordered quest prefixes, catalog IDs, cross-model consistency, and safe positions against authored foundation solids.
- [x] Added atomic model restoration boundaries, copied persistence snapshots, definition isolation, and rejection of invalid or destroyed restores.
- [x] Added one manual localStorage slot with fresh reads, explicit overwrite/delete, and missing/invalid/incompatible/unavailable outcomes. Failed validation and storage operations preserve existing data.
- [x] Changed `SceneManager` to stage disabled scene roots, commit successful construction, roll back failures, reject nested transitions, and clean up on destruction.
- [x] Connected saved position/model restoration through the foundation builder, with a resting body and a default camera aimed at the restored player.
- [x] Added P/HUD checkpoint controls with save/load/delete feedback, native focus, shared modal/input suspension, pointer-lock handoff, and scrollable touch layouts.
- [x] Verified reset/reload checkpoint retention, restored dialogue/quest/journal behavior, stale callbacks, partial-construction failure/retry, and application teardown.
- [x] Corrected a 320×568 HUD/prompt overlap introduced by the save control; compact portrait/landscape layouts retain ≥44 px buttons.
- [x] Completed existing gameplay regressions and the architecture, controls, and contributor handoff; checked off the final core-system milestone.

### Files and decisions

- Checkpoint contract and storage: `src/scenes/FoundationState.ts`, `src/systems/SaveSystem.ts`.
- Model snapshots/restoration: `src/systems/QuestSystem.ts`, `src/systems/InventorySystem.ts`.
- Scene transition and composition: `src/core/SceneManager.ts`, `src/core/Game.ts`, `src/scenes/FoundationScene.ts`.
- Shared geometry and initial camera: `src/data/foundation.ts`, `src/player/CharacterModel.ts`, `src/player/CameraController.ts`.
- Presentation: `src/ui/CheckpointPanel.ts`, `src/ui/GameHud.ts`, `src/ui/game.css`.
- Tests: `tests/save.test.mjs`, `tests/scene-manager.test.mjs`, and restoration cases in `tests/{quest,inventory}.test.mjs`. Added no dependencies.
- Documentation: `README.md`, `AGENTS.md`, `docs/{TASKS,ARCHITECTURE,AGENT_CONTEXT,GAME_DESIGN}.md`, and `src/systems/README.md`.
- Policy: **Save checkpoint** replaces `last-wave.checkpoint` for the current browser/site origin. **Reset test area** and page reload start fresh gameplay while retaining the checkpoint; **Load checkpoint** explicitly restores it. **Delete checkpoint** preserves current playable progress. Loads rebuild the existing foundation area through the same lifecycle as startup/reset. The detailed envelope and validation rules are in [ARCHITECTURE.md](ARCHITECTURE.md).

### Verification record

Verification on **2026-11-04**, against production preview `http://127.0.0.1:4178/`, using headless Chrome **156.0.8078.79** on Windows through CDP.

- `pnpm test` — **50/50 passed**: eight dialogue, fourteen quest/integration, nine inventory, twelve save/validation/storage, and seven scene-lifecycle tests. New cases cover every reachable quest/clue combination, full validation, safe/unsafe positions including rotated boxes, copied snapshots, atomic restoration, storage failures, overwrite/delete, stale reads, disabled staging, rollback, nested transitions, and destruction.
- `pnpm build`, `pnpm lint`, and `pnpm typecheck` — passed after the compact-layout correction and test lint fix.
- Save/load acceptance — **36/36 browser checks passed**. Verified fresh, early-clue, accepted, inspected, and completed saves; restored objective/dialogue choices; full journal text; repeated checkpoint rollback; elevated obstacle-top restoration; and correctly aimed cameras with stopped bodies.
- Keyboard/mouse acceptance covered P/HUD opening, P/Escape/Enter/button closing, ignored repeat/modified shortcuts, native focus, pointer-lock release/resumption, stopped momentum, suspended movement/sprint/orbit/zoom/interactions, and exclusive dialogue/journal/checkpoint state.
- Invalid/stale reads covered malformed JSON, unknown version/scene/objective, duplicate/missing-required clues, out-of-bounds positions, solid penetration, and checkpoint deletion after menu opening. The scene and stored data were preserved on rejection. Reload with malformed storage started normally.
- Injected quota, removeItem, and localStorage-access failures produced usable feedback. Blocked storage at startup still allowed play; later unblocked access recovered the original save.
- Injected a scene-builder exception after creating the candidate player rigid body. The partial hierarchy was destroyed, current scene and checkpoint survived, and body/render/collision stores remained **19/45/34**. Retrying loaded successfully. One expected, caught error log records this deliberate fault; normal desktop/mobile runs had no unexpected console, shader, asset, or network errors.
- Three repeated loads and three reset-callback invocations with the checkpoint menu open retained one scene, 19 bodies, one HUD, and one of each modal panel. Retained old interaction callbacks were released and could not change restored state. Direct app destruction while the save menu was open removed UI/input/scene state and preserved storage.
- Emulated touch passed full save/reset/load/report flow, suspended/resumed movement and look, ≥44 px controls, contained text, and short-viewport scrolling at **390×844**, **844×390**, **360×640**, **320×568**, and **640×360**. Desktop restored/error states, mobile restoration, and compact HUD/menu screenshots were visually reviewed.
- Supplemental **640×360 desktop** acceptance with touch emulation disabled passed: HUD, quest, interaction prompt, and feedback remained inside the viewport without overlap; the checkpoint menu fit the viewport with scrolling and four 44 px-high buttons. No browser errors were recorded, and both HUD/menu screenshots were visually reviewed.
- Existing gameplay regressions — foundation **34/34**, quest **18/18**, dialogue **14/14**, and inventory/journal **23/23 browser checks passed** against the final build. All five suites passed **125/125 checks**, covering movement/camera/collision, dialogue, quest order, clue acquisition, reset, teardown, input, touch, and scene save/load.
- `pnpm exec prettier --check src tests docs README.md AGENTS.md index.html package.json public/assets` and `git -c core.safecrlf=false diff --check` — passed. Reviewed the runtime, test, and documentation diff and all new files.
- `pnpm fmt` — reports only the pre-existing `pnpm-lock.yaml` formatting finding.

Local browser commands (preview on port 4178; isolated Chrome CDP on port 9223). Run sequentially because the scripts share a page:

```powershell
$env:GAME_URL = 'http://127.0.0.1:4178/'
$env:VERIFY_PREFIX = 'last-wave-save'
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-save-verify.mjs"
$env:VERIFY_PREFIX = 'last-wave-save-foundation'
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-verify.mjs"
$env:VERIFY_PREFIX = 'last-wave-save-quest'
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-quest-verify.mjs"
$env:VERIFY_PREFIX = 'last-wave-save-dialogue'
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-dialogue-verify.mjs"
$env:VERIFY_PREFIX = 'last-wave-save-inventory'
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-inventory-verify.mjs"
```

Workspace-local evidence is under `C:\Users\HP\AppData\Local\Temp\opencode\`: `last-wave-save-verification.json`, the `last-wave-save-{foundation,quest,dialogue,inventory}-verification.json` reports, `last-wave-save-compact-desktop-verification.json`, and the screenshots listed in each report. The CDP helper/scripts are local artifacts; use `pnpm test` and the manual route below on a fresh clone.

### Manual checkpoint acceptance

1. Start the game. Press **P** or click/tap **Save / load**. Confirm the local-checkpoint policy, missing-state feedback if the slot is empty, focused controls, and suspended gameplay. Close with P, Escape, and **Close** on separate attempts.
2. Move to a clear spot and save. Confirm **Checkpoint saved**, the timestamp, objective count, and clue count. Close and confirm clicking the scene resumes desktop movement/camera controls.
3. Collect the signal-box note before accepting the quest, save, reset, and load. Confirm the saved position, 0/3 quest progress, and one readable journal entry. Repeat after accepting, after inspecting, and after completing the report.
4. Advance beyond a checkpoint and load it again. Confirm the exact earlier objective and matching guide choices. Complete the next objective once; repeated pickups/reporting must not duplicate state.
5. Save while standing on a block or stump. Reset and load; confirm the player remains grounded on its top and movement/camera input resumes normally after closing the menu.
6. Reload the page. Confirm fresh gameplay and an available saved checkpoint; explicitly load it. Delete the checkpoint and confirm current gameplay remains intact. Save again.
7. In browser storage tools, replace this game's `last-wave.checkpoint` value with malformed JSON or change its `version` to 99. Open the menu and confirm invalid/incompatible feedback. Restore the original value or explicitly save a replacement. Change the slot while the menu is open and verify Load reads the current value.
8. Restrict site storage if your browser supports it. Confirm playable startup and save/load failure feedback rather than a crash; restore the permission and retry.
9. Repeat save/reset/load with touch in portrait and short landscape. Check readable HUD/prompt separation, scrolling when needed, ≥44 px buttons, closed-dialogue/journal handoff, and resumed movement.
10. Repeat against `pnpm build` + `pnpm start` and check the console for unexpected errors.

### Limitations and continuation

- Transitions currently exercise the existing foundation area through fresh and restored construction. The scene builder is synchronous; asynchronous asset/scene-loading behavior needs its own contract when introduced. LW-S001 below adds version-1 checkpoint migration.
- Saves use one browser/site-origin slot. Backend/account persistence belongs to the later NestJS/PostgreSQL roadmap.
- Physical devices, gamepads, Firefox/Safari, and hardware performance remain under LW-F002. Touch checks used browser emulation.
- Commands used Node **22.20.0** and pnpm **10.32.1**; verification on the declared Node **≥22.23.2** version remains in LW-F002. The existing lockfile formatting finding is tracked separately.
- Continuation: **LW-S001** below adds the Episode 1 opening prototype. **LW-F002 hardware acceptance** remains open, including the checkpoint route and Node version alignment.

## LW-S001 — Episode 1 opening story prototype

Owner: **Lead game engineering**. Priority: **P1**. Dependency: **LW-C004**. Status: **Complete; automated browser acceptance passed**.

### Source and scope

- Read both original DOCX documents in full: the design bible (v1.0, 2026-11-02) and Episode 1 story/level design (same version/date).
- Implemented the §1A/M1 opening **story flow inside the existing foundation area**, consistent with the current scene boundary. This is a playable prototype, not completion of the full coffee-shop scene.
- Preserved the authored bulletin and four friend lines. The player is Friend A (**You**); the fictional NPC is Friend B (**Friend**). Optional attendant, reminder, bag description, and prototype-handoff copy are draft implementation text.

### Completed implementation

- [x] Added **Play story / Replay intro**, a reader-paced sequence, per-beat speakers, Continue, Skip/Escape, stale-input protection, and a reduced-motion camera option initialized from OS preference.
- [x] Added lazy, procedural story stations: a table with two drinks and bag/phone, a readable TV screen, an attendant/counter, a fictional friend, and a turquoise BEACH handoff marker.
- [x] Reused proximity/line-of-sight interactions and branching dialogue for optional TV and attendant conversations. Collected belongings become unavailable to interaction while the table stays solid.
- [x] Authored opening → belongings → follow-friend objectives. Skipping only completes the opening beat; leaving early prompts a reminder; replay does not advance or reset later objectives.
- [x] Added a protected quest-item category and readable bag entry, distinct from clue counts. Pickup starts the friend's simple, pausable authored route.
- [x] Coordinated four exclusive modals, player/actor suspension, pointer lock, focus, active camera, reset, and app teardown.
- [x] Extended manual checkpoints to version 2 with independent opening progress, bag/prerequisite consistency, and position checks against active story solids. Version-1 saves migrate in memory without being rewritten by a read.
- [x] Added rollback for partial story-prop construction and scene-owned material/texture/callback cleanup.
- [x] Added seven cutscene/authored-story tests and four save/migration tests. Updated narrative continuity, architecture, controls, and contributor handoff.
- [x] Corrected compact-portrait confirmation-message padding after checkpoint regression exposed a 9 px overlap at 320×568.
- [x] Passed final story, checkpoint, and foundation browser suites after the spacing correction; reviewed screenshots and finalized acceptance evidence.

### Files and decisions

- Authored story and layout: `src/episodes/episode-01/{opening,openingLayout}.ts`.
- Foundation-owned composition and actor route: `src/episodes/episode-01/{OpeningPrototype,OpeningActors}.ts`, `src/scenes/FoundationScene.ts`.
- Shared rendering helpers: `src/scenes/{primitives,createTextSign}.ts`; default framing: `src/player/CameraController.ts`.
- Sequence and model contracts: `src/systems/{CutsceneSystem,QuestSystem,InventorySystem,InteractionSystem,SaveSystem}.ts`, `src/scenes/FoundationState.ts`.
- App/UI: `src/core/Game.ts`, `src/ui/{CutscenePanel,GameHud,JournalPanel,CheckpointPanel}.ts`, `src/ui/game.css`.
- Tests: `tests/cutscene.test.mjs`, `tests/save.test.mjs`.
- No dependencies or imported third-party assets were added. The installed Engine scripts contain no authored narrative runner or NPC waypoint routine. The sequence is plain TypeScript; the small per-frame actor routine is an Engine Script. Canvas-texture materials follow the version-matched official video-texture recipe.

### Verification record

- `pnpm test` — **61/61 passed**: seven cutscene/opening, eight dialogue, fourteen quest, nine inventory, sixteen save/validation/storage/migration, and seven scene-lifecycle tests.
- `pnpm build`, `pnpm lint`, and `pnpm typecheck` — passed after the compact-portrait spacing correction. Earlier import-order findings were corrected.
- Final production browser suites on **2026-11-04** — **94/94 checks passed**: story **24/24**, checkpoint **36/36**, and foundation **34/34**, all against the rebuilt spacing correction at `http://127.0.0.1:4178/`.
- Production story acceptance — **24/24 browser checks passed** in headless Chrome **156.0.8078.80** on Windows. Verified all five source lines, manual pacing, Continue/Skip/Escape/replay, OS reduced-motion preference, modal focus and exclusive input/camera handoff, optional conversations, ordered objectives, unique bag pickup, friend movement/pause, and completion.
- Story persistence checks passed for save/reset/load, completed-save reload, version-1 migration without storage rewriting, invalid prerequisites, retired callbacks, partial-stage rollback/retry, reset during playback, and application teardown. Foundation-only state has 19 bodies / 2 targets; the built opening has 22 bodies / 7 targets.
- Story touch checks passed at **390×844**, **844×390**, **360×640**, **320×568**, and **640×360**, including contained captions/journal, ≥44 px controls, pickup, save/load, and completion. Broadcast, friend exchange, TV transcript, bag journal, completion, and all five HUD/caption screenshot pairs were visually reviewed. Normal story runs recorded no unexpected console, shader, asset, or network errors.
- Checkpoint regression — **36/36 browser checks passed** with version-2 saves. Covered fresh/early-clue/accepted/inspected/completed restoration, modal input/focus, invalid and stale reads, storage failures, scene-construction rollback/retry, reset, teardown, and all five touch viewports. The corrected **320×568** layout has a **7 px gap** between prompt and confirmation. Normal runs recorded no unexpected errors; deliberate scene-construction fault injection produced one expected, caught error log.
- Foundation regression — **34/34 browser checks passed**, including movement/sprint/stop, ledge jumping, all collision cases, camera, interactions, reset, teardown, and touch. Walking measured **4.98 m/s**, sprint **7.64 m/s**, and **5.04 m/s** after releasing Shift.
- The first foundation attempt used forced SwiftShader at roughly 4 FPS (frame deltas clamped to 0.1 s), yielding 2.75 m/s and failing the existing speed assertion. Repeating with Chrome's normal Intel UHD 620 / D3D11 renderer passed all 34 checks. Low-frame-rate movement remains part of LW-F002 hardware acceptance.
- Initial visual review found the bag waypoint obstructing the TV shot; the shot was reframed and the waypoint hidden during playback. The story runner now waits for actual NPC arrival. Checkpoint regression subsequently found a 9 px prompt/message overlap at 320×568; compact message padding was reduced before rebuilding.
- Final broadcast, friend exchange, completion, compact story, restored-checkpoint, and corrected compact-layout screenshots were visually reviewed after the rebuild.
- `pnpm fmt` — reports only the pre-existing `pnpm-lock.yaml` formatting finding after README/architecture table alignment.
- `pnpm exec prettier --check src tests docs README.md AGENTS.md index.html package.json public/assets` and `git -c core.safecrlf=false diff --check` — passed. Reviewed the tracked runtime changes, new source/tests, and final documentation diff. Changes remain uncommitted.

Local production preview:

```powershell
pnpm exec vite preview --host 127.0.0.1 --port 4178 --strictPort
```

Browser commands (isolated Chrome CDP on port 9223). Run sequentially because the scripts share a page:

```powershell
$env:GAME_URL = 'http://127.0.0.1:4178/'
$env:VERIFY_PREFIX = 'last-wave-story-final'
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-story-verify.mjs"
$env:VERIFY_PREFIX = 'last-wave-story-save-final'
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-story-save-verify.mjs"
$env:VERIFY_PREFIX = 'last-wave-story-foundation-final'
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-verify.mjs"
```

The checkpoint regression script is a copy of the LW-C004 runner, updated to expect saved version **2** and to use **99** as the unsupported-version fixture. Final reports are `last-wave-story-final-verification.json`, `last-wave-story-save-final-verification.json`, and `last-wave-story-foundation-final-verification.json`, with their listed PNG screenshots under `C:\Users\HP\AppData\Local\Temp\opencode\`. These scripts/evidence are local artifacts; use `pnpm test` and the manual routes on a fresh clone.

### Manual story acceptance

1. Run `pnpm dev` and choose **Play story**. Read the broadcast and all four friend lines with Continue. Check speaker changes, readable captions, and paused movement/camera/world actions.
2. Replay and use **Skip opening** and Escape. Toggle **Keep gameplay camera**. Confirm control/focus handoff and that holding Enter does not fast-forward.
3. Approach the BEACH marker before collecting belongings. Interact; the reminder must leave the quest at 1/3.
4. Inspect the TV transcript and talk to the attendant, including the news branch. These conversations must not change progress or require a purchase.
5. Move beside the amber-marked table and interact. Confirm one **Bag & phone**, 2/3 objectives, a hidden bag/waypoint, and the friend walking toward the marker.
6. Press J. Read the protected story item, check the separate clue count, and close. Actor/player controls resume. Replay the opening and verify progress and inventory are retained.
7. Save with P, reset, and explicitly load. Check the bag remains collected and the friend waits at the exit. Interact with the marker to reach 3/3 and read the prototype handoff.
8. Save completion, reload, and load again. Check source text, collected items, and progress. Try a legacy version-1 checkpoint; use version **99** to test the unsupported-version message in the current build.
9. Repeat on touch in portrait and landscape. Check readable non-overlapping HUD/prompt, ≥44 px controls, scrollable captions/journal, movement, pickup, and save/load.
10. Check the console and repeat against `pnpm build` + `pnpm start`.

### Limitations and next action

- The prototype ends at a handoff marker within the foundation scene. The full café room, seated/standing character staging, patrons/fan, voiced/video broadcast, and actual beach transition/checkpoint remain for the dedicated scene milestone. The café roadmap checkbox remains open.
- Only the story's opening is playable. Beach/evacuation, hospital, city quests, finale, and real-player pairing remain later milestones; the original story/bible own their continuity.
- Story saves are manual, local, and site-origin scoped. The friend restores at the route destination after pickup; transient cinematic/animation time is not saved.
- Physical devices, gamepads, Firefox/Safari, and target-hardware performance remain in **LW-F002**. Verification uses Node **22.20.0**, below the declared **≥22.23.2** minimum; alignment remains open.
- Next concrete action: complete **LW-F002** with the new opening/checkpoint route and declared Node version, then scope the dedicated café scene and beach-arrival transition as **LW-S002**.

## LW-A001 — Visual asset sourcing and import guidance

Owner: **Lead game engineering**. Dependency: **LW-S001**. Status: **Guidance complete; first import delivered in LW-A002**.

- Inspected the current character/station builders, minimal AppBase bootstrap, physics-only asset loader, and empty runtime-asset categories to explain the visible blockout.
- Added asset sources, format guidance, a café/character starting set, and the repository-specific import workflow to `public/assets/README.md`; updated the contributor handoff.
- Checked official KayKit, Kenney, Quaternius, and Poly Haven provider pages and the Fab marketplace on **2026-11-04**. These are candidates; downloaded geometry, rigs, materials, and runtime performance have not been evaluated.
- Verification: `pnpm exec prettier --check public/assets/README.md docs/TASKS.md docs/AGENT_CONTEXT.md` and `git -c core.safecrlf=false diff --check` — passed. This task changes documentation only; LW-S001 records the latest runtime acceptance.
- Next action: choose café/character visual references and a free/paid asset budget, then select one environment kit and one rigged character/animation set for import evaluation. Art preparation can proceed alongside LW-F002; dedicated café implementation remains scoped under LW-S002.

## LW-A002 — Imported Tideline café dressing

Owner: **Lead game engineering**. Priority: **P1**. Dependency: **LW-S001 and the supplied `items/` assets**. Status: **Complete; automated browser acceptance passed**.

### Completed implementation

- [x] Organized all **30 supplied files**, preserving original bytes and recording original filenames, destinations, sizes, sources, and SHA-256 hashes in `asset-library/catalog.json`.
- [x] Selected ten static, self-contained GLBs totaling **383,300 bytes** for `public/assets/props/cafe/`. Archived twenty reserve/source files by category in `asset-library/`, including the original fan FBX and byte-identical duplicate table.
- [x] Inspected decoded vertex bounds and authored transforms; recorded uniform scale, pivot compensation, grounding, and facing once per model. Shared-container instances retain imported hierarchies and unscaled physical roots.
- [x] Dressed the opening as **Tideline**: dining table/chairs and drinks, stocked trestle backbar, coffee machine, fridge, vending machine, pendant/desk lights, tile floor, teal paneling, timber/brass trim, and brand/menu signs. Added three warm unshadowed lights.
- [x] Integrated the furniture with the existing bag/phone, TV, attendant, friend, and exit interactions. Shared the seven story solids with checkpoint validation, reframed the two opening shots, and routed the friend clear of the furniture.
- [x] Registered container/texture handlers and preloaded the selected set once before scene creation. Resets/loads reuse registry resources; stage destruction releases instances and procedural textures. Reset waits for the initial scene while assets load.
- [x] Checked the ten runtime source licenses: dining set and vending machine are **CC BY 3.0**; the other eight are **CC0**. Shipped `public/assets/credits.html` and linked **3D art credits** from the checkpoint menu.

### Files and decisions

- Asset selection/calibration: `src/data/cafeModels.ts`, `public/assets/props/cafe/`, `asset-library/{README.md,catalog.json}` and its categorized source directories.
- Loading and instance ownership: `src/core/{AssetManager,Game}.ts`, `src/scenes/{FoundationScene,createModelInstance,primitives}.ts`.
- Visual/story composition: `src/episodes/episode-01/{CafeDressing,cafeLayout,OpeningPrototype,openingLayout}.ts`.
- Credits/presentation: `public/assets/{README.md,credits.html}`, `src/ui/{CheckpointPanel.ts,game.css}`.
- Handoff: `README.md`, `AGENTS.md`, `docs/{TASKS,ARCHITECTURE,AGENT_CONTEXT}.md`, and the episode README. Added no dependencies or future scenes.
- Imported meshes/materials belong to the app registry; scene roots own instances. Visual calibration, furniture collision data, and story rules remain independently owned. Older story checkpoints inside newly furnished footprints are rejected without rewriting storage; foundation-only saves retain their existing position rules.

### Verification record

Completed on **2026-11-05**, using the production preview at `http://127.0.0.1:4178/` and headless Chrome **156.0.8078.80** on Windows through CDP.

- `pnpm test` — **61/61 passed**, including the existing save tests that iterate all seven story solids. `pnpm build`, `pnpm lint`, and `pnpm typecheck` — passed, with fresh runs after the final preload/reset guard.
- Browser acceptance — **104/104 checks passed**: furnished story **24/24**, checkpoint **36/36**, foundation **34/34**, asset lifecycle **8/8**, and delayed startup **2/2**. The first four suites ran after the final furniture/route corrections; the final reset-during-preload guard received targeted delayed-loading, reset, and story-start acceptance.
- Story acceptance covered reader-paced source dialogue, camera/reduced-motion handoff, optional conversations, actual keyboard/touch movement into the solid table, unique bag pickup, friend departure, completion, replay, checkpoint restoration, legacy migration, rollback, and teardown. All five emulated touch viewports passed: **390×844**, **844×390**, **360×640**, **320×568**, and **640×360**.
- Three reset/rebuild/load cycles retained the same **10 container resources / 73 registry assets**, one scene root, and five UI surfaces. Body/render/collision stores returned to **19/45/34** with **9 textures** after reset, and **26/107/41** with **17 textures** when furnished. With HTTP caching disabled, only the ten startup GLB requests occurred; scene operations made no additional model requests. All rigid-body roots retained unit scale.
- Application destruction unloaded the shared containers and released the scene, asset registry, graphics device, keyboard, UI, and devtools registration. Blocking the coffee-machine download produced retry feedback and the same clean disposal; unblocking and reloading restored play. Its caught startup error and blocked requests are expected fault-injection evidence. Normal runs recorded **no unexpected console, shader, asset, or network errors**.
- Holding one model download left startup at nine loaded containers, zero scene roots/bodies, and no open modal. Reset, story, journal, and checkpoint actions left that state intact. Releasing the download enabled the 19-body foundation, normal reset, and 26-body story.
- Unsafe story saves inside the back wall, backbar, fridge, vending machine, and expanded seating footprint were rejected without changing the current scene or stored bytes. A foundation-only save at the appliance footprint loaded normally.
- Initial visual measurement found sinking drinks and floating tabletop props. Final sampled contacts have **<0.04 mm** absolute surface deviation, with both glasses exactly on the table; furniture is grounded at the **0.014 m** tile finish. Screenshots of the two camera shots, overview, counter/backbar/appliances, pickup/completion, compact captions, checkpoint menu, and startup failure were visually inspected.
- The first movement regression found that the wider dining collider caused the nearby friend to win target selection over the bag. Adjusted the friend's starting point and exit route; keyboard/touch pickup passed afterward, and per-frame rendered bounds confirmed the departure clears all café furniture.
- One inspected 1280×800 café view reported **195 draw calls**, **17 textures**, and approximately **60 FPS / 16.7 ms**. This is a local observation; target-device performance remains under LW-F002.
- `pnpm exec prettier --check src tests docs README.md AGENTS.md index.html package.json public/assets asset-library` and `git -c core.safecrlf=false diff --check` — passed. Reviewed the task's source, new files, catalog, credits, and documentation diff. Changes remain uncommitted alongside the pre-existing gameplay/story work.
- `pnpm fmt` — reports only the pre-existing `pnpm-lock.yaml` formatting finding. Commands used Node **22.20.0** / pnpm **10.32.1**; pnpm reports the existing Node **≥22.23.2** version mismatch.

Local commands, with the production preview on port 4178 and isolated Chrome CDP on port 9223. Run browser scripts sequentially:

```powershell
$env:GAME_URL = 'http://127.0.0.1:4178/'
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-cafe-preview.mjs"
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-cafe-regression.mjs"
$env:VERIFY_PREFIX = 'last-wave-cafe-save'
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-story-save-verify.mjs"
$env:VERIFY_PREFIX = 'last-wave-cafe-foundation'
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-verify.mjs"
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-cafe-assets-verify.mjs"
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-cafe-loading-verify.mjs"
```

The café story wrapper updates only the prior story runner's furnished body count and friend destination expectations. Reports are `last-wave-cafe-{story,save,foundation,assets,loading}-verification.json`, placement data is `last-wave-cafe-measurements.json`, and screenshots use the corresponding `last-wave-cafe-*` prefixes under `C:\Users\HP\AppData\Local\Temp\opencode\`. These are workspace-local artifacts. For a fresh clone, run repository checks and the manual route below.

### Manual review and next action

1. Run `pnpm dev`, wait for startup, and choose **Play story**. Inspect the TV shot, friend exchange, seating, coffee counter, stocked backbar, appliances, and lighting. Check **Keep gameplay camera** as well.
2. Walk toward the marked table, collect the bag/phone, inspect optional conversations, and follow the friend to the BEACH marker. Repeat with touch.
3. Save, reset, and explicitly load several times. Confirm the furnished stage and progress return without duplicate props. Open **Save / load → 3D art credits**.
4. In browser network tools, delay or block one café GLB and reload. Startup actions should remain inert during loading; a failed load should show retry feedback. Unblock and reload to recover.
5. Next concrete action: complete **LW-F002 hardware acceptance and Node alignment** with the furnished opening and retained-checkpoint route. Physical mobile devices, gamepads, Firefox/Safari, and representative performance budgets remain unverified.
6. Next art action: evaluate a licensed rigged character and compatible movement clips, then identify/export the fan source to GLB. Characters, bag/phone, TV, and counter still use procedural geometry. The dedicated café scene and actual beach transition remain scoped under **LW-S002**.

## LW-A003 — Cinematic Tideline café and animated cast

Owner: **Lead game engineering**. Priority: **P1**. Dependencies: **LW-S001 / LW-A002**. Status: **Complete; automated browser and visual acceptance passed**.

### Completed implementation

- [x] Prepared **28 CC0 prop GLBs** and **nine rigged character variants**, with textured civilian clothing/appearance, a suited commuter, and ten compatible animation clips each. Preserved all 30 supplied originals and recorded archive/output hashes, calibration, credits, and preparation commands.
- [x] Rebuilt Tideline with furnished tables, seated patrons, counter service, illustrated windows/walls, signage, warm local lights, imported bag/TV, and an eager seated launch preview. Gameplay, camera and ledge-controller foundations remain integrated.
- [x] Added a separately animated, centered ceiling fan above **each of four tables**, sharing one calibrated asset and rotating at **540°/second**. Measured ceiling contact and swept-blade clearance against furniture, walls, beams and pendant lights.
- [x] Added animated seated listening/talking, a continuous friend stand-up and departure before pickup, imported player locomotion, reader-paced speaker bubbles, moving TV/speaker cameras, and a steady-camera option initialized from reduced-motion preference.
- [x] Replaced the Navy TV presentation with **Elizabeth Lee / Voice of America**, _The Inside Story — Confronting the Climate Crisis_, Episode 89. The **15.4-second** excerpt uses programme **00:55.25–01:10.65**, original voice, poster, and six synchronized captions. Runtime video/poster/VTT total **752,599 bytes**. Retired Navy source/specification remain archived.
- [x] Added original café music, bulletin ducking, muted ambient TV looping, user-gesture playback, readable fallback transcript, retry, stalled-playback recovery, visibility/time-scale pause, and stale-event/teardown guards.
- [x] Replaced the enclosure with **200×180 m** open ground, **15 neighboring buildings**, shops/houses, sidewalks, crosswalk, side street, palms/planters, lamps, and beach-direction signage.
- [x] Added **eight walking pedestrians**, including **two suited commuters**, **three carried sun umbrellas**, **two briefcases**, **four moving cars**, and **two animated seated drivers**. Corrected wheel axes/hubs/spokes, cabin and seat geometry, steering/dashboard placement, character grounding, head clearance, and ambient lighting.
- [x] Added kinematic actor collision, pedestrian yielding, traffic queuing, occupied-destination wrap prevention, long-frame movement limits, modal pause/resume, and restored-player spawn clearance.
- [x] Enabled native static/dynamic batching with scene-owned groups. Transparent windows and non-uniform cones retain their normal render path for sorting and shading.
- [x] Added the pumpkin/bat/web wordmark, pumpkin favicon, and black branded startup screen with reduced-motion loading indicator.
- [x] Updated static checkpoint validation for the enlarged ground, buildings, planters, and furnished café. Existing v1/v2 migration, both quests, unique inventory, reset/load rollback, and application cleanup remain supported.

### Files and decisions

- Composition/behavior: `src/episodes/episode-01/{CafeDressing,CafeArtwork,CafeSurroundings,StreetLife,OpeningPrototype,OpeningActors,OpeningCamera,OpeningMedia,CafeTelevision}.ts`, `cafeLayout.ts`, `openingLayout.ts`, `opening.ts`, and the media JSON files.
- Integration: `src/core/{Game,AssetManager,SceneManager}.ts`, `src/scenes/`, `src/player/`, shared definitions in `src/data/`, and the existing quest/inventory/interaction systems.
- Presentation: `src/ui/`, `index.html`, `public/assets/{last-wave-logo,pumpkin-icon}.svg`.
- Asset pipeline: `scripts/`, `asset-library/`, prepared runtime GLBs/media, runtime inventory and credits. No new runtime dependency was added.
- Imported registry resources are app-owned; instances, procedural resources, media, and batch groups are scene-owned. All 37 stored model inspections match the independently audited fields, including `commuterSuit`.
- At LW-A003 acceptance, the opening quest finished at the doorway and street population was ambient. LW-S002 below adds the requested instructional, pedestrian-direction and admission progression; populated beach and disaster remain in LW-S003–LW-S004.

### Verification record

Completed on **2026-11-06**. Environment: Windows, portable **Node 22.23.4**, pnpm **10.32.1**, PlayCanvas **2.23.3**, production preview **`http://127.0.0.1:4178/`**, headless Chrome **156.0.8078.80** through CDP **9223**. Browser runners share a page and run sequentially.

- `pnpm typecheck`, `pnpm lint`, and `pnpm build` — **passed**; `pnpm test` — **62/62 passed**. All four checks were repeated after the final shop-sign correction.
- `pnpm exec prettier --check src tests docs README.md AGENTS.md index.html package.json public/assets asset-library scripts` — **passed**. `pnpm fmt` reports only the pre-existing **`pnpm-lock.yaml`** formatting finding.
- `git -c core.safecrlf=false diff --check` — **passed**. Reviewed the tracked diff and new source, scripts, tests, documentation, calibration/provenance records, and runtime asset inventory. Changes remain uncommitted alongside the earlier core/story work.
- Cinematic gameplay: **22/22 passed** — seated/locomotion joint motion, stand-up/departure, optional dialogue, real movement/collision pickup, doorway completion, replay, checkpoints, v1 migration, unsafe-position rejection, construction rollback, reuse and teardown.
- Reporter/media: **15/15 passed** — real gesture and decoded frames, original voiced video, captions/mute, camera motion, natural one-shot completion, reader-paced replies, replay, blocked/missing/stalled media, retry, visibility/time-scale pause and cleanup.
- Touch/responsive: **26/26 passed** — **390×844, 844×390, 360×640, 320×568, 640×360**, plus compact desktop. Covered caption fallback/retry, contained ≥44 px controls, speaker framing, reduced motion, bag pickup, scrollable journal/checkpoint, reset/load, real drag movement/look and doorway completion.
- Supplemental startup/tutorial: **8/8 passed** — held/blocked/released character loading, inert startup actions, partial-app disposal, reload recovery, credits, independent early clue collection, tutorial HUD switching, report prerequisite, and both completed quests/items after reload.
- Four-fan acceptance: **8/8 passed** — four distinct centered instances, 540°/second motion, ceiling/swept-blade clearance, zero-time/modal pause, cinematic animation, resource-stable reset, and two room/four individual table captures. The eight suites above/below total **105/105 passing browser checks**, with no unexpected console, network, asset or shader issues; injected failures were explicitly classified.
- Street behavior: **16/16 passed** — actor counts and animation, hand-locked props, pause/time scale, all wheel axes/contacts, yielding, traffic queue/wrap clearance, long frames, real physical car collision, following colliders, restored-player clearance, and three resource-stable scene replacements.
- Skinned-pose/contact audit: **4/4 passed**, with **24 samples** spanning complete walking/seated cycles. Animated sole support gaps: **0.47–18.01 mm**; umbrella head clearance: **13.56–14.45 cm**; driver seat gaps: **2.15–2.34 mm**, head clearance: **2.14–5.09 cm**; all cabin/backrest/sole bounds clear. All 16 tyre support gaps are **3.12–5.33 mm** above the rendered road.
- Batching capture/measurement after the sign correction: **6/6 passed**, all six refreshed image pairs visually reviewed with no visible regression. Unbatched → batched draws: **1252→602, 1618→857, 943→476, 828→464, 1198→770, 983→490** (36–52% reduction), in `avenue-east`, `avenue-west`, `moving-car`, `umbrella`, `car-mid-roll`, `umbrella-mid-stride` order. Differing pixels per **1,024,000**: **1, 0, 0, 524, 1, 2**. Repeat captures are byte-identical; cross-path comparison is **not byte-gateable** because transformed-vertex precision/execution changes. The harness binds the resolved default read framebuffer and samples completed-frame draw counts.
- Asset audit: all hashes/calibration matched for **28 props, nine characters, 30 preserved originals, and seven source archives**; all **37 stored inspections** match the independently audited fields. Every rig has ten clips and **67 compatible animation target paths**. Props total **1,741,332 bytes**, characters **19,022,704 bytes**, deployed music **2,228,256 bytes**. The suited commuter is **1,750,900 bytes**. The audit's **3,068,942 audio bytes** include the archived synthetic bulletin.
- Stable runtime/replacement counts: **37 containers / 421 registry assets / 122 textures / 954 render components / 59 rigid bodies / 59 collisions / 21 animation components / seven targets**. All physical roots retain unit scale; old media/callbacks/groups are released.
- Harness corrections: media assertions now await decoded frames and measurable camera movement. The first landscape-touch pickup tapped the departing friend after nearest-target selection changed during screenshot capture; the final touch route waits for the friend to clear the table before tapping the bag. The complete five-layout rerun passed.
- Visual review covered the initial **16 placement views** and **six café/fan views**. Shop-sign subtitles were partially obscured by window sills; moved their local front offset from **`depth / 2 + 0.13`** to **`depth / 2 + 0.3`** in `CafeSurroundings.ts`. Regenerated all **16 production placement views** and inspected refreshed avenue, commuter, and vehicle views to confirm clear subtitles. Resource counts remained stable and the placement report recorded no issues.
- Verification chronology: the complete **105-check browser acceptance** preceded that sign-only correction. Type-check, lint, all **62 tests**, production build, **16 placement captures**, and **six-pair batching acceptance** were repeated afterward. The suite totals above use the latest result for each suite.
- Final production models and reporter files are byte-identical to their `public/assets/` sources. Both `public/assets/video/` and `dist/assets/video/` contain only **`climate-reporter.jpg`**, **`climate-reporter.mp4`**, and **`climate-reporter.vtt`**; retired media remains outside the deployed assets.

Local commands (browser suites sequential; source audit is independent):

```powershell
$env:PATH = "$env:LOCALAPPDATA\Temp\opencode\node-v22.23.4-win-x64;$env:PATH"
$env:GAME_URL = 'http://127.0.0.1:4178/'
$env:VERIFY_PREFIX = 'last-wave-street'
pnpm fmt
pnpm exec prettier --check src tests docs README.md AGENTS.md index.html package.json public/assets asset-library scripts
pnpm typecheck
pnpm lint
pnpm test
pnpm build
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-cinematic-gameplay-verify.mjs"
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-cinematic-audio-verify.mjs"
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-resume-touch-verify.mjs"
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-resume-supplemental-verify.mjs"
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-table-fans-verify.mjs"
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-street-behavior-verify.mjs"
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-street-pose-audit.mjs"
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-street-batching-verify.mjs"
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-street-inspect.mjs"
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-cinematic-assets-audit.mjs"
git -c core.safecrlf=false diff --check
```

Workspace-local reports/screenshots are under **`C:\Users\HP\AppData\Local\Temp\opencode\`**. Reports use `last-wave-street-{gameplay,media,touch,supplemental,fans,street-behavior,street-poses,batching,assets}-verification.json`. Pose/placement records are `last-wave-street-{pose-measurements,placement}.json`; model audits are `last-wave-street-asset-inspections.json`. The runners/evidence are local acceptance artifacts; the manual route below is portable to a fresh clone.

### Manual review, limitations, and next action

1. Start the app and inspect the black Halloween loader, café launch, four ceiling fans, reporter playback/captions, speaker shots, sound and steady-camera controls. Try skipping and retrying blocked media.
2. Finish the exchange, collect the bag/phone, open the journal, try optional conversations, and use **Head outside**. Explore both sidewalks/crosswalk, shop façades, suited commuters, umbrellas, drivers and rotating wheels. Stand in front of pedestrians/traffic, then move aside.
3. Open/close journal and checkpoint menus during street movement. Save at the café and along the street; restart, reload, and explicitly load. Verify progress and actor clearance, no duplicate objects, and the credits link.
4. Repeat on physical phones/tablets and a gamepad; record devices, browser versions, touch sprint/jump, audio behavior, frame time, and low-frame-rate movement under **LW-F002**. Emulated touch and headless draw counts do not establish device performance or hardware input acceptance. Firefox/Safari and representative-device budgets remain unverified.
5. **Next concrete work:** complete LW-F002 device acceptance; continue the requested story flow in LW-S002, followed by LW-S003 and LW-S004. The current startup loader is not a beach/disaster transition. The scene milestone restriction in `AGENTS.md` remains in force.

## LW-S002 — Guided street and beach entry

Owner: **Game/story engineering**. Priority: **P1**. Dependency: **LW-A003**. Status: **Complete; automated browser acceptance passed**.

### Completed implementation

- [x] Added three short, exclusive movement/look/interaction lessons after belongings pickup. Keyboard, mouse and touch instructions match the preserved starter controls. Progress requires **1.3 m of actual movement**, **20° of input-driven camera rotation**, then the eligible doorway interaction; acknowledgement alone grants nothing.
- [x] Authored eight ordered entry objectives, reusable pedestrian directions and live distance guidance. The signed route runs east past **Lemon Market**, across the quiet side street, then left into the beach plaza. The independent signal-box quest/clue remain playable and tracked.
- [x] Gave the friend a solid, unit-scale kinematic capsule with continuous stand-up, accompanying routes, adaptive catch-up, waiting and player/actor yielding. Cumulative route projection handles both short planter corners; sideways contact tolerance prevents a player beside the friend blocking its doorway departure.
- [x] Built the broad sea-green entrance arch, ticket booth, signs, queue rails and animated patrons. Reader-paced officer shots show the booth on the left and queue on the right. Authored dialogue placement keeps those destinations visible on compact screens.
- [x] Added one attainable **10-credit purchase for two protected day passes**, funded by reserved money on the collected phone. Declining, repeated input and stale callbacks cannot duplicate payment or passes. Officer and queue cinematics share one guarded cutscene system, skip and steady-camera preferences.
- [x] Added a black branded loading handoff. A disabled candidate is constructed and validated before committing the safe white-sand/boardwalk arrival with both characters. Construction/activation failures retain the original area and paid admission with **Retry entry / Back to the queue**. Successful arrival does not automatically overwrite the manual checkpoint.
- [x] Extended checkpoints to **version 3**: all three quests, inventory and `tideline` / `beach-arrival` area. Version-1/version-2 reads migrate in memory without rewriting stored bytes; previously completed departures retain the three lessons, and only newly obstructed entrance positions relocate. Restore clears the player body and places nearby actors safely.
- [x] Added **Launch game** before importing the Engine, development Inspector, physics and models. The initial inert canvas has no graphics context; the loader handles duplicate launch, startup retry and module disposal. **Play story** gates media sources/playback, including unplayed checkpoints. Reload returns to the lightweight launcher.
- [x] Added immediate visibility/focus media pause and application suspension using the native Engine's time scale/render policy. Returning restores the exact previous settings and existing modal locks. Retired media, scene resources, input listeners and UI are disposed through their owners.
- [x] Updated architecture, controls, narrative continuity and contributor handoff. Added no dependencies or asset replacements.
- [x] Closed all eight browser suites, reviewed their 98 captures, reran supported-Node repository checks, and finalized acceptance and hardware follow-up.

This user-requested admission/tutorial sequence extends the source draft's direct café-to-beach handoff and supersedes its earlier no-mandatory-purchase wording for the entry beat. `docs/EPISODE_01.md` records the amendment. The existing signal-box tutorial is independent and does not satisfy these requested street instructions.

### Files and decisions

- Progress/content/layout: `src/episodes/episode-01/{entry,entryLayout,StreetEntryProgress}.ts` and the existing opening definitions.
- Scene composition/presentation: `src/episodes/episode-01/{StreetEntry,BeachEntrance,BeachArrival,EntryActors,EntryCamera}.ts`, `OpeningPrototype.ts`, `OpeningActors.ts`, `StreetLife.ts` and `src/scenes/FoundationScene.ts`.
- Companion/input: `src/player/{CompanionController,CompanionRoute,ControlPractice}.ts`. The generated third-person controller and ledge correction remain the input/movement foundation.
- Persistence/lifecycle: `src/scenes/FoundationState.ts`, `src/systems/{SaveSystem,QuestSystem,CutsceneSystem}.ts`, `src/core/Game.ts` and the existing staged `SceneManager` contract.
- UI/launch: `src/ui/{TutorialPanel,TransitionPanel,CheckpointPanel,CutscenePanel,GameHud}.ts`, `game.css`, `index.html`, `src/main.ts`, `src/inspector.ts` and `vite.config.ts`.
- Verification: `tests/{street-entry,companion-route,save,scene-manager}.test.mjs` and workspace-local muted CDP runners. Shared sign generation accepts an optional height for the wide entrance signs.
- The area discriminator stays inside `sceneId: 'foundation'`. Imported registry resources remain app-owned; each area owns its entities, procedural materials/textures, batches, media and interactions. Phone funds are derived from bag/pass ownership rather than a second mutable wallet.

### Verification record

Finalized on **2026-11-08**. The preceding session completed the browser suites below; this continuation reviewed their retained reports/screenshots and reran repository checks.

Environment: Windows, portable **Node 22.23.4**, pnpm **10.32.1**, PlayCanvas **2.23.3**, headless Chrome **156.0.8078.80**, production preview **`http://127.0.0.1:4178/`** and development **`http://127.0.0.1:5178/`**. Suites ran sequentially in one isolated browser on CDP **9223**, with **`--mute-audio`** and browser closure in the runner's `finally` block.

- `pnpm test` — **76/76 passed**, including ordered input/directions/admission, duplicate/stale actions, queue cancellation/retry, every checkpoint stage, migration, area/ownership invariants, arrival candidates, route corner/static-clearance checks and scene rollback.
- `pnpm typecheck`, `pnpm lint`, and `pnpm build` — **passed**. SHA-256 comparison before/after rebuilding matched all **59 production files**, including `Game-BXyRo9Tc.js`, `index-Dh-j4eZL.js`, and `index-CUgBb-zf.css`. The retained browser evidence covers this byte-identical output.
- `pnpm exec prettier --check src tests docs README.md AGENTS.md index.html vite.config.ts package.json public/assets asset-library scripts` — **passed**, including the finalized documentation. `pnpm fmt` reports only the previously recorded `pnpm-lock.yaml` formatting finding.
- Launch/resource acceptance — **11/11 passed**: production/development lazy loading, four compact launcher layouts, keyboard launch, one live app, silent unplayed save/load, explicit decoded reporter/music playback, real background-tab pause/resume, preserved developer time/render settings and modal locks, reset/reload, and blocked-model startup retry.
- Gameplay — **15/15 passed**: animated café cast and continuous friend stand-up, real WASD/pointer-lock lessons and doorway input, solid companion contact and modal/replay suspension, acknowledged pedestrian directions, keyboard traversal of the signed route, reader-paced officer shots, one protected purchase, visible queue, black loading and safe arrival with friend dialogue/save support.
- Checkpoints — **16/16 passed**: all nine entry stages, independent clue/pass state, reset/reload retention, dynamic actor clearance, v1 and all four v2 opening stages, newly occupied-position migration, invalid/incompatible state rejection, paid replay, and three resource-stable Tideline/arrival round trips.
- Recovery — **6/6 passed**: construction/activation rollback, paid-admission retention through Back and Retry, successful entry without automatic saving or duplicate purchase, failed checkpoint construction and retry, reset during officer dialogue, and destruction during black loading with inert retained actions.
- Touch/responsive acceptance — **28/28 passed** at **390×844**, **844×390**, **360×640**, **320×568**, and **640×360**, plus compact **640×360 desktop**. Actual left/right gestures and doorway taps completed lessons; directions, officer/booth/queue framing, steady mode, purchase, loading, arrival, journal and reset/load remained usable. Compact error/retry/back controls were contained and returned to paid admission.
- Companion — **5/5 passed**: doorway clearance beside a player, yielding/resumption when directly blocked, waiting within six metres, real sprint traversal through both planter corners and the full street, and sustained sprint-speed arrival collision from all four sides.
- Independent guide/clue — **7/7 passed**: early clue collection, acceptance, reinspection and one-shot reporting alongside entry progress; reset/load and arrival retention; and readable combined quest/navigation feedback at **320×568 touch** and **640×360 touch/desktop**.
- Cinematic media — **15/15 passed**: gesture-gated decoded reporter/music playback, captions/mute, time-scale and visibility pause/resume, natural bulletin end, all four reader-paced source replies, replay/skip and stale-event protection, blocked/missing video and music retry, the stalled-playback watchdog, and application cleanup.
- All eight suites passed **103/103 checks** with **no unexpected console, shader, asset or network issues**. Logged faults were limited to deliberately blocked startup/media requests and injected arrival/checkpoint failures.
- Visually reviewed all **98 report-listed screenshots** through **15 contact sheets** and selected full-size originals, including desktop/mobile arrival and officer framing. Confirmed the isolated verification browser was closed.
- `git -c core.safecrlf=false diff --check` — **passed**. Reviewed the pending runtime/test diff, new LW-S002 modules/tests, and finalized documentation diff.

### Reproduction commands

Use the supported portable Node in this workspace, or install a supported version on a fresh clone:

```powershell
$env:PATH = "$env:LOCALAPPDATA\Temp\opencode\node-v22.23.4-win-x64;$env:PATH"
pnpm test
pnpm typecheck
pnpm lint
pnpm build
pnpm exec prettier --check src tests docs README.md AGENTS.md index.html vite.config.ts package.json public/assets asset-library scripts
git -c core.safecrlf=false diff --check
```

Serve production and development in separate terminals:

```powershell
pnpm exec vite preview --host 127.0.0.1 --port 4178 --strictPort
```

```powershell
pnpm exec vite --host 127.0.0.1 --port 5178 --strictPort
```

Run browser suites sequentially through the muted owner/cleanup wrapper:

```powershell
$env:GAME_URL = 'http://127.0.0.1:4178/'
$env:DEV_URL = 'http://127.0.0.1:5178/'
$env:VERIFY_PREFIX = 'last-wave-entry-final'
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-run-muted.mjs" last-wave-launch-verify.mjs last-wave-entry-gameplay-verify.mjs last-wave-entry-checkpoints-verify.mjs last-wave-entry-recovery-verify.mjs last-wave-entry-touch-verify.mjs last-wave-entry-companion-verify.mjs last-wave-entry-guide-verify.mjs last-wave-cinematic-audio-verify.mjs
```

Reports are **`last-wave-entry-final-{launch,gameplay,checkpoints,recovery,touch,companion,guide,media}-verification.json`** with corresponding PNG captures under **`C:\Users\HP\AppData\Local\Temp\opencode\`**. The 15 visual-review sheets are `last-wave-entry-review-*.jpg`, generated by `last-wave-entry-review-captures.py` in the same directory. The CDP loader activates Launch game for gameplay suites; launcher checks explicitly opt out. These runners/evidence are workspace-local; repository checks and the manual route below are portable to a fresh clone.

### Manual acceptance, limitations, and next action

1. Open the page and leave it idle. Confirm no game sound/video or 3D asset/GPU startup. Activate **Launch game** with mouse, keyboard or touch; the café loads and waits silently for **Play story**. Verify startup retry if a model request fails.
2. Play the reporter and friend exchange, collect the bag/phone, and acknowledge each lesson. Confirm actual movement/look is required and **Head outside** completes interaction practice. The solid friend departs, waits and accompanies the route.
3. Ask a pedestrian for directions; leaving early grants nothing. Acknowledge the route, walk around pedestrians and the planter, follow the signs past Lemon Market and cross the side street to the arch. Stop/run and inspect companion spacing/collision.
4. Read the four officer beats; inspect the booth and queue shots and steady-camera mode. Visit the booth, decline once, buy both passes, check the receipt/journal, and revisit to confirm there is no second charge.
5. Join the visible queue. Confirm exclusive black loading followed by both characters on the boardwalk/white-sand arrival, completed entry progress and optional friend dialogue. On a loading failure, inspect **Retry entry** and **Back to the queue**; both retain paid admission.
6. Save during lessons, street progression, paid admission and arrival. Reset/reload and explicitly load. Confirm the next objective, safe actor placement, all inventory and independent signal quest. Delete the slot without changing current gameplay. Unplayed saves must still wait for Play story.
7. Switch tabs/focus during media, a modal and loading; return to the same suspended state. Check developer pause/slow-motion/render settings survive. Repeat on compact portrait/landscape layouts and check readable text, visible destinations and ≥44 px controls.
8. Record physical desktop/mobile devices, gamepads, Firefox/Safari, low-frame-rate movement and representative performance under **LW-F002**. Headless Chrome and touch emulation do not establish hardware/audio-output or cross-engine acceptance. Hot-module replacement was code-reviewed; its live trigger was not exercised.

**Handoff at completion:** complete **LW-F002** hardware acceptance using this route, then extend the arrival composition under **LW-S003**. Subsequent beach and wave implementations are recorded below.

## LW-S003 — Beach exploration

Owner: **Environment/story engineering**. Priority: **P1**. Dependency: **LW-S002**. Status: **Complete; automated browser acceptance passed**.

### Completed implementation

- [x] Extended the existing black loading handoff into a populated **32×28 m** white-sand/boardwalk area with both friends, preserving the `[0, 1.08, 3.6]` default spawn and paid-admission rollback/retry.
- [x] Added six striped umbrellas, seven supported loungers, towels, signs, swim markers and a citrus cart with five displayed drinks. Furniture, poles, rails, sign posts and stationary people share authored footprints with checkpoint validation and navigation.
- [x] Prepared four fitted swimwear variants from preserved **Quaternius CC0** bodies and compatible clips. Each has seven in-place clips and embedded 512 px textures; source records, hashes, bind calibration and animated support offsets are retained. Five stationary beachgoers, an attendant, two yielding walkers and four swimmers provide the relaxed social interval.
- [x] Added reader-paced friend conversation, two included chilled citrus waters and shoreline observation as three **free-order discoveries**. Both friend replies lead to the same acknowledged social moment; declining/leaving/revisiting cannot grant early or duplicate progress. Optional beachgoer dialogue supplies directions. The HUD lists remaining moments, the nearest stop and a playable chapter-end/save message.
- [x] Reused the solid companion with clear-ground following around scenery and moving walkers. Routes refresh at most every 0.75 seconds, use **1.15 m walker clearance**, allow outward escape from already-close encounters, and stop/retry when no route is available. Regression coverage includes head-on and already-yielding encounters.
- [x] Added a reusable **65×65-vertex** calm-water surface, analytic normals and three animated foam bands. Swimmer height follows the same surface function; per-rig idle/walk/swim/float offsets keep feet grounded and heads visible. Beach lighting is tuned separately from Tideline.
- [x] Generated original **24-second mono surf/gull ambience** without third-party samples. Playback starts after committed arrival or explicit beach Load, shares mute, pauses with beach modals/background/developer time, and exposes retry after blocked/missing/stalled playback. An eight-second watchdog and generation guards protect pending playback and teardown.
- [x] Added **version-4 checkpoints** for all four quests, inventory and either area. V1–v3 migrate on read without rewriting stored bytes; v3 retains admission and earlier progress, relocating only formerly clear beach positions now occupied by dressing. Every discovery subset restores independently.
- [x] Kept beach controls readable from **320×568 portrait** through compact landscape/desktop. The wrapping Controls popover stays contained; narrow portrait interaction prompts dock below the objective card.
- [x] Updated architecture, narrative continuity, asset preparation/credits, controls and contributor handoff. Added no dependencies.

### Files and decisions

- Composition/content: `src/episodes/episode-01/{BeachArrival,BeachDressing,BeachLife,BeachNavigation,BeachWater,BeachAudio}.ts`, `beach.ts`, `beachLayout.ts` and `beachAudio.json`.
- Integration/persistence: `src/core/Game.ts`, `src/scenes/{FoundationScene,FoundationState}.ts`, `src/systems/{QuestSystem,SaveSystem}.ts`, `src/player/{AnimatedCharacter,CompanionController}.ts`, `src/data/characterModels.ts` and the beach HUD/checkpoint UI.
- Preparation/provenance: `scripts/{prepare-beach-assets.py,beach_clothing.py,prepare-beach-audio.py}`, shared helpers in `prepare-cafe-assets.py`, `asset-library/beach-{selection,preparation,inspection}.json`, `asset-library/audio/beach-preparation.json` and the prepared files/credits in `public/assets/`.
- Rules remain engine-independent: `QuestSystem` defaults to ordered objectives and adds validated unique subsets for `order: 'any'`; snapshots use canonical authored order. `FoundationState` owns admission/area/discovery invariants. `tests/beach.test.mjs` covers these contracts and static/dynamic navigation.
- Imported containers remain app-owned; each area owns its instances, procedural meshes/materials/textures, batch groups, interactions and media. The existing controller and ledge correction remain the movement foundation.
- The two drinks are included in the paid passes and count as one shared discovery. Loungers are unoccupied; swimming is ambient beyond the rail. Completion leaves exploration/save available at the LW-S004 continuation point.

### Verification record

Finalized on **2026-11-08** using Windows, portable **Node 22.23.4**, pnpm **10.32.1**, PlayCanvas **2.23.3** and headless Chrome **156.0.8078.80** at **`http://127.0.0.1:4178/`**. Isolated CDP browsers used **`--mute-audio`** and closed in the runner's `finally` block.

- `pnpm test` — **88/88 passed**, including all six discovery orders/eight subsets, same-size progress rollback, acknowledged dialogue, v1–v4 migration/ownership/position invariants, static navigation and two moving-walker regressions.
- `pnpm typecheck`, `pnpm lint` and `pnpm build` — **passed** after the final portrait-layout change. Production chunks are `Game-DJpzqDj7.js`, `index-Bjb8ZjmZ.js` and `index-BejHlyc-.css`.
- `pnpm exec prettier --check src tests docs README.md AGENTS.md index.html vite.config.ts package.json public/assets asset-library scripts` — **passed** after formatting the root README and shipped asset README/credits. `pnpm fmt` reports only the previously recorded **`pnpm-lock.yaml`** formatting finding.
- Visual/animation — **3/3 passed**: complete arrival, furniture/swimwear captures, and movement in at least two non-root joints for every one of the 12 ambient rigs.
- Gameplay — **12/12 passed**: silent unplayed launch with all 41 containers, real queue-to-beach handoff, walking/sprinting to the cart/shore, acknowledged conversations, no duplicate charge/progress, all six discovery orders, traversable lounger/umbrella aisles, following friend and manual v4 save after completion.
- Checkpoint/recovery — **21/21 passed**: all eight discovery subsets, reset/reload retention, v1/v2/v3 migration, newly occupied legacy positions, malformed/unpaid/out-of-area saves, blocked/full storage, construction/activation rollback, paid retry, failed checkpoint activation, four alternating area reloads, deletion and app destruction with inert retained actions.
- Audio/pause — **14/14 passed**: decoded 24-second loop, shared mute across areas, modal/zero-time/tab/focus suspension, preserved developer pause, blocked autoplay/request recovery, eight-second loading/stall timeout, late promise isolation, and source/listener/watchdog teardown.
- Touch/responsive — **12/12 passed** at **390×844**, **844×390**, **360×640**, **320×568**, **640×360 touch** and **640×360 desktop**. Real left/right drags move/stop/look; arrival/retry/help/interaction remain contained without overlap. All three discoveries, completion, journal and checkpoint work with readable scrolling modals and ≥44 px controls.
- Environment/collision — **16/16 passed**: population/prop counts and unit-scale physical roots; finite animated water/foam with unit normals and stable buffers; sprint collision at four rails, cart, rotated lounger, umbrella pole, beachgoer and attendant; solid friend, player/walker yielding, and both approaching/already-yielding companion detours without overlap or deadlock.
- Posed-vertex measurement — **1/1 passed**, sampling **21 poses per ambient character** for land grounding, visible swimmer heads and submerged lower geometry.
- Total browser acceptance: **79/79 checks**, with **no unexpected console, shader, asset or network issues**. Expected logs were limited to injected candidate failures, a deliberately blocked ambience request and an aborted retired media request. Environment/pose suites were refreshed after the detour correction; touch/visual/gameplay were refreshed after the final portrait fix.
- Reviewed all **72 report-listed screenshots** using **14 contact sheets** and selected full-size originals, including lounger supports, swimmer waterlines, shoreline text and compact portrait/landscape controls. All isolated verification browsers are closed.
- Asset verification — **92 unique manifest-file size/SHA-256 checks passed**, covering all **30 supplied originals**, all **41 prepared GLBs**, source archives/files and media. Validated all four new GLB structures/clip catalogs and the WAV format. Four new rigs total **6,896,708 bytes**; all prepared GLBs total **27,660,744 bytes**; ambience is **1,058,444 bytes**.
- Post-format production reconciliation — rebuilt successfully, then matched all **60 public files** to their deployed copies. **62/64 build-file SHA-256 hashes** match the retained pre-format report, including JavaScript, CSS, entry HTML, models and media. The two changed files are the formatted `dist/assets/README.md` and `dist/assets/credits.html`. All manifest/GLB/WAV checks passed again.
- `git -c core.safecrlf=false diff --check` — **passed**. Reviewed the tracked runtime/test diff, new beach modules/tests/preparation scripts, manifests, credits and finalized documentation. LW-S002 and LW-S003 changes remain uncommitted.

Normal beach observations: **41 containers / 517 registry assets / 31 bodies and colliders / 317 renders / 14 animations / four interaction targets / 97 textures**. Alternating reloads retained **83 persistent textures / 387 geometry buffers / 8,399,780 vertex bytes / 1,511,100 index bytes** on the beach and **103 / 535 / 9,212,020 / 1,610,760** respectively in Tideline. Engine skin palettes and dynamic batch partitions may change transient totals; cleanup checks also verify ownership and stable persistent resources.

### Reproduction commands

Run repository checks with supported Node, then serve production in a separate terminal:

```powershell
$env:PATH = "$env:LOCALAPPDATA\Temp\opencode\node-v22.23.4-win-x64;$env:PATH"
pnpm test
pnpm typecheck
pnpm lint
pnpm build
pnpm exec prettier --check src tests docs README.md AGENTS.md index.html vite.config.ts package.json public/assets asset-library scripts
pnpm fmt
git -c core.safecrlf=false diff --check
```

```powershell
pnpm exec vite preview --host 127.0.0.1 --port 4178 --strictPort
```

Workspace-local browser and artifact commands:

```powershell
$env:GAME_URL = 'http://127.0.0.1:4178/'
$env:VERIFY_PREFIX = 'last-wave-beach-acceptance'
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-run-muted.mjs" last-wave-beach-visual.mjs last-wave-beach-gameplay-verify.mjs last-wave-beach-recovery-verify.mjs last-wave-beach-audio-verify.mjs last-wave-beach-touch-verify.mjs last-wave-beach-environment-verify.mjs last-wave-beach-pose-measure.mjs
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-beach-artifact-check.mjs"
python "$env:LOCALAPPDATA\Temp\opencode\last-wave-beach-review-captures.py"
```

Evidence lives under **`C:\Users\HP\AppData\Local\Temp\opencode\`**: `last-wave-beach-acceptance-{visual,gameplay,recovery,audio,touch,environment,pose-measure}-verification.json`, their PNG captures, `last-wave-beach-review-*.jpg`, `last-wave-beach-capture-index.json` and `last-wave-beach-artifact-verification.json`. The preserved `last-wave-beach-artifact-verification-pre-format.json` and `last-wave-beach-artifact-reconciliation.json` record the final build comparison. Runners/evidence are workspace-local; repository checks and the manual route below are portable to a fresh clone.

### Manual acceptance, limitations, and next action

1. Follow LW-S002's launch/story/lessons/directions/officer/ticket/queue route. Confirm black loading reaches both characters on the populated beach, retains both passes and starts surf/gull ambience only after arrival.
2. Walk the boardwalk, umbrella/lounger aisles and beach perimeter. Inspect feet, lounger supports, swimwear, four animated swimmers and calm water/foam. Stop near the friend, cross a walker's path, then move away; check collision, waiting, detours and resumption.
3. In any order, finish the friend's exchange, accept the two included citrus waters and acknowledge the shoreline. Leave/decline once and revisit; incomplete choices must remain available and completed discoveries must count once. Read the optional beachgoer dialogue.
4. Save after zero, one, two and three discoveries. Restart/reload and explicitly Load; confirm exact discoveries, earlier quests, bag/passes/clue and safe nearby actors. Completion keeps walking/interactions/save available. Deleting the slot must preserve live progress.
5. Open dialogue, journal and checkpoint; switch tabs/focus and exercise developer pause. Beach motion/audio must pause without rewinding or losing progress. Toggle sound across a café restart and beach reload; block the ambience request once and verify **Enable beach sound** recovery.
6. Repeat in narrow portrait and compact landscape, including the expanded Controls menu and sound-retry label. Check readable scrollable dialogs, ≥44 px buttons and separation of interaction prompts from objectives/help.

Physical mobile/desktop devices, physical gamepads, Firefox/Safari, hardware audio quality/output, sustained frame-time/memory budgets and low-frame-rate collision acceptance remain under **LW-F002**. Headless Chrome and touch emulation establish functional/layout coverage, not representative device performance. Live HMR remains code-reviewed rather than exercised. The bounded placeholder-dressed beach has ambient swimming and empty loungers; player swimming/seating and carried-drink animations are outside this milestone.

**Handoff at completion:** complete **LW-F002** device/browser/performance acceptance using the route above, then implement the selected **LW-S004** continuation. Its completed warning/evacuation/blackout record follows. The hospital remains a separate later scene.

## LW-S004 — Wave, panic, and blackout

Owner: **Gameplay/cinematic engineering**. Priority: **P1**. Dependency: **LW-S003**. Status: **Complete; automated browser acceptance passed**.

### Completed implementation

- [x] Added explicit **Continue story** after all three beach discoveries. Reader-paced **retreating water → fleeing birds → pointing crowds → wave reveal** beats carry the source's higher-ground danger cue. Warning skip hands off to playable evacuation.
- [x] Added green-arrow navigation, three ordered route gates, an opened evacuation gate and a solid 4 m-high dune ramp. The crowd separates the friend at the dune approach; reaching the final gate stages a rigged fall, lowered viewpoint, blinking eyelids, an unidentified approaching figure and black loading.
- [x] Added reusable wave/foam and gull geometry, crowd point/run poses, swimmer-to-run transitions, and procedural rumble/wind, whistle and heartbeat. All **33 evacuees** can reach higher ground, yielding to the player/friend and one another. Captions, shared mute, steady/reduced-motion presentation, pause and retry span the sequence.
- [x] Added a recoverable ending with **Save blackout checkpoint**, **Replay wave & evacuation**, **Return to the calm beach** and **Save / load menu**. Mid-run **Retry wave** rebuilds the warning. Replay/recovery retain discoveries, passes and the manual slot; failed construction retains the current scene with usable recovery.
- [x] Added **version-5 checkpoints** with safe `before-wave` / `after-blackout` boundaries. Mid-wave/offshore capture projects onto clear beach ground. Versions 1–4 validate historical geometry before migrating, preserving valid old progress and relocating only newly obstructed positions. No automatic checkpoint write was added.
- [x] Expanded the city to **320×240 m**, two avenues, **39 neighboring buildings, 20 pedestrians, eight Porsche cars and four drivers**. Expanded the beach to **96×48 m**, **18 umbrellas, 31 loungers, 17 stationary beachgoers, eight walkers, eight swimmers and one attendant**. Removed the entrance cross-gate/rear fence and shoreline fence; the open shallows have ground support.
- [x] Adapted the supplied PlayCanvas Porsche reference with **Lionsharp Studios / CC BY-SA 4.0** attribution, preserved source, calibrated wheel nodes, fixed calipers, independent clear-coated paint and fitted rigged drivers. Offline reduction retains **52,568 of 652,660 source triangles**.
- [x] Rebuilt all **13 rig GLBs** with relaxed full-body locomotion: upright breathing posture, open hands, gentle alternating arm swings and authored strides. Shared speed matching, gait hysteresis, phase-preserving blends and post-physics grounding smooth idle/walk/jog/sprint. The stock controls, camera and ledge shim remain the movement foundation.
- [x] Corrected immediate fall-to-blink visibility and narrow-screen audio-failure layout after visual review. Refreshed the affected browser suites and corrected a supplemental camera fixture before accepting its front/side movement captures.
- [x] Updated architecture, task/context handoff, narrative continuity, play instructions, asset preparation and shipped credits. Added no runtime dependencies.

### Files and decisions

- State/content: `src/episodes/episode-01/{WaveProgress,wave,waveLayout}.ts`. `WaveProgress` owns `calm → warning → evacuating → separated → falling → blinking → loading → complete`; progression is independent of rendering. Warning beats are reader-paced; the run has no chase timeout. Fall/blink/loading use **2.4 / 6.4 / 1.2 game seconds**.
- Presentation: `BeachWave.ts`, `WaveSurge.ts`, `WaveBirds.ts`, `WaveCrowd.ts`, `WaveCamera.ts`, `WaveAudio.ts`, `EvacuationRoute.ts`, `src/ui/{WaveEndPanel,CutscenePanel,GameHud}.ts` and `game.css`. One shared `CutsceneSystem` retains cinematic exclusivity; gameplay locking is separate from presentation pause.
- Integration/recovery: `src/core/{Game,AssetManager}.ts`, `src/scenes/{FoundationScene,FoundationState}.ts`, `src/systems/SaveSystem.ts` and `CheckpointPanel.ts`. `Game.ts` rebuilds replay/recovery through the existing rollback-safe `SceneManager`. Stable beach recovery uses **`[0, 1.04, -25.8]`**; loading after-blackout returns to the ending panel.
- World/traffic: `src/data/{foundation,vehicleModels}.ts`, `CafeSurroundings.ts`, `StreetLife.ts`, `StreetVehicle.ts`, `BeachEntrance.ts`, `BeachDressing.ts`, `BeachLife.ts`, `BeachWater.ts`, `BeachNavigation.ts`, `beachLayout.ts` and `entryLayout.ts`. Historical geometry remains explicit for old checkpoints.
- Movement/preparation: `src/data/{locomotion,characterModels}.ts`, `src/player/{AnimatedCharacter,PlayerAnimation,PlayerController,CompanionController}.ts`, `EntryActors.ts`, `scripts/{casual_animation.py,prepare-cafe-assets.py,prepare-beach-assets.py,prepare-traffic-assets.mjs}` and their asset manifests/inspections.
- Quaternius UAL1 idle/formal-walk profiles retain **22% finger curl** and remove **65% mean spinal hunch**; jog/sprint retain **30% curl**. Runtime uses baked compatible tracks rather than individual-body-part rotation. `PlayerAnimation.postUpdate()` reads completed physics/grounding. Controller tuning is **`speedGround: 20`, `sprintMult: 4.5`**; all input/camera mappings remain stock.
- Driver seat recline is **−24°**, with **24° baked neck counter-rotation**. `PORSCHE_DRIVER_SEATS` and animated support tables own calibration. Grounding acceptance uses decoded skinned vertices with **bone-world × inverse-bind** matrices and exact collider-top/overlay heights.

### Verification record

Automated acceptance finalized on **2026-11-09**, with a closeout refresh on **2026-11-10**. Environment: Windows, portable **Node 22.23.4**, PlayCanvas **2.23.3**, headless Chrome **156.0.8078.80**, production preview **`http://127.0.0.1:4178/`**. Browser verification ran with **`--mute-audio`**; every isolated browser closed in the runner's `finally` block.

- Repository tests — **100/100 passed** after final runtime/UI corrections. Coverage includes wave prerequisites/order/timing/skip/destruction, v1–v5 migration and ownership, historical geometry conflicts, expanded routes and the existing dialogue/quest/inventory/scene contracts.
- TypeScript, ESLint and production build — **passed** using the supported Node binary. Current runtime chunks: **`Game-TjUHTAsk.js`**, **`index-C0OeniTa.js`**, **`index-BTLh_8cT.css`**.

| Browser suite            |      Checks | Coverage                                                                                                             |
| ------------------------ | ----------: | -------------------------------------------------------------------------------------------------------------------- |
| All rigs                 |       13/13 | Each rig's bound relaxed walk, upright torso, hands, stride and ground contact                                       |
| Locomotion               |         8/8 | Player idle/walk/jog/sprint, speed synchronization, blending and support                                             |
| Wave poses               |         3/3 | Grounded point/run/fall presentation and swimmer transitions                                                         |
| Real-input controls/gait |         7/7 | Walk/sprint/stop, camera-relative movement, jump/landing, zoom and modal handoff                                     |
| Companion                |         5/5 | Solid following, catch-up, waiting/yielding, route continuity and pause                                              |
| Porsche traffic          |       11/11 | Calibration, wheel-only rotation, paint isolation, drivers, yielding/wrapping and disposal                           |
| Expanded world           |         8/8 | Buildings/populations, both street extensions, open barriers/shore, admission, discoveries and saves                 |
| Wave flow                |       13/13 | Explicit start, four warning beats, actual gate/ramp movement, separation, fall, blink and saved ending              |
| Recovery/pause           |       15/15 | Skip/retry/replay, safe snapshots, mute/steady, modal/developer/background pause, failed reconstruction and teardown |
| Crowd                    |         3/3 | All 33 reach safety, eight swimmers become runners, blocking/resumption and clearance                                |
| Wave audio               |       12/12 | Lazy graph, escalation/filter/pulse, shared mute, pause, failed/late resume, retry/watchdog and cleanup              |
| Touch/layout             |       18/18 | Portrait/landscape captions, sound retry, actual drags/gates, ≥44 px controls, ending and save/recovery              |
| **Core total**           | **116/116** | **No unexpected console, shader, asset or network issues**                                                           |

- Supporting checks — **1/1 seated/vehicle calibration** with seven captures and **1/1 supplemental gait views** with four captures. The corrected gait fixture disables the stock camera controller and asserts a stable inspection camera, replacing the earlier invalid sightlines.
- Measured walking is approximately **1.34 m/s**, sprint **7.55 m/s**, torso lean **7°**, arm/leg correlation **−0.856**, and finger extension **0.97**. Porsche steering grip gaps are approximately **0.0155 / 0.0248 m**. These are sampled acceptance observations, not device-performance claims.
- Final flow/recovery/touch refresh passed **46/46** after the synchronous player-hide and backed audio-status corrections. Other suites retain their accepted geometry/animation/runtime evidence; earlier vehicle acceptance used `Game-O0Z4UVU7.js`, and most preceding core suites used `Game-B_y6bsdt.js`. Reports retain exact timestamps. Expected issues are canceled retired media and the deliberately injected **`Error: wave builder injected`** rollback failure.
- Asset audit passed **94 unique file size/SHA-256 records**, including **30 supplied originals**, all **42 GLB structures/calibrations/animation target paths**, Porsche attribution and WAV format. GLB totals: props **1,741,332**, café rigs **19,147,644**, beach rigs **7,170,752**, Porsche **2,656,804** — **30,716,532 bytes**.

Normal city observations: **564 registry assets / 171 textures / 130 bodies and colliders / 2,144 renders / 40 animations**; repeated replacement retained **12,026,396 vertex bytes / 2,207,796 index bytes**. Beach replay/recovery retained **92 bodies/colliders / 944 renders / 37 animations / four targets / 93 persistent textures / 538 geometry buffers / 10,302,532 vertex bytes / 1,923,324 index bytes**. Transient skin palettes/dynamic batches can change on activation, so checks also verify persistent resource identity and live ownership.

#### 2026-11-10 closeout

- Re-ran repository tests (**100/100 passed**), TypeScript, ESLint and production build successfully with **Node 22.23.4** and the commands below. Rebuilt after formatting the shipped credits; runtime chunk names remain those recorded above.
- Fresh production wave flow passed **13/13 checks**, producing **14 captures**. Actual movement crossed the inland/separation gates and climbed the ramp; fall/blink/loading reached the recoverable ending and saved the version-5 **after-blackout** boundary. Reviewed representative wave, evacuation/separation, fall/blink and ending captures. No unexpected console, shader, asset or network issues; the one recorded issue is expected cancellation of retired beach ambience. The muted isolated browser closed successfully. Report timestamp: **`2026-11-10T07:38:18.433Z`**.
- Fresh asset/deployment audit passed **94 unique size/SHA-256 records**, **30 supplied originals**, **42 GLBs / 30,716,532 bytes**, and byte-for-byte deployment of **61 public files**. Report timestamp: **`2026-11-10T07:38:24.566Z`**.
- Closeout edits cover README/task-table formatting, shipped credits wrapping and this verification handoff. Scoped Prettier and `git -c core.safecrlf=false diff --check` passed. Full Prettier reports only the previously recorded **`pnpm-lock.yaml`** formatting finding.
- Changes remain **uncommitted**. Preserve the unrelated `Sign-login/` work. The next action and hardware/browser/audio/performance limitations remain recorded below under **LW-F002**.

### Reproduction commands

Repository script equivalents, executed with the supported Node binary:

```powershell
$env:PATH = "$env:LOCALAPPDATA\Temp\opencode\node-v22.23.4-win-x64;$env:PATH"
node --test tests/*.test.mjs
node node_modules/typescript/bin/tsc --noEmit
node node_modules/eslint/bin/eslint.js .
node node_modules/vite/bin/vite.js build
node node_modules/prettier/bin/prettier.cjs --check src tests docs README.md AGENTS.md index.html vite.config.ts package.json public/assets asset-library scripts
node node_modules/prettier/bin/prettier.cjs --check .
git -c core.safecrlf=false diff --check
```

Serve production in a separate terminal:

```powershell
node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4178 --strictPort
```

Workspace-local browser suites run sequentially inside the muted runner:

```powershell
$env:GAME_URL = 'http://127.0.0.1:4178/'
$env:VERIFY_PREFIX = 'last-wave-grounded'
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-run-muted.mjs" last-wave-all-rigs.mjs last-wave-locomotion-verify.mjs last-wave-wave-poses.mjs last-wave-controls-gait.mjs last-wave-entry-companion-verify.mjs last-wave-vehicle-verify.mjs last-wave-gait-views.mjs
$env:VERIFY_PREFIX = 'last-wave-final'
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-run-muted.mjs" last-wave-wave-world.mjs last-wave-wave-flow.mjs last-wave-wave-recovery.mjs last-wave-wave-crowd.mjs last-wave-wave-audio.mjs last-wave-wave-touch.mjs
$env:VERIFY_PREFIX = 'last-wave-closeout'
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-run-muted.mjs" last-wave-wave-flow.mjs
node "$env:LOCALAPPDATA\Temp\opencode\last-wave-artifact-check.mjs"
python "$env:LOCALAPPDATA\Temp\opencode\last-wave-review-final-captures.py" grounded
python "$env:LOCALAPPDATA\Temp\opencode\last-wave-review-final-captures.py" final
```

Evidence is under **`C:\Users\HP\AppData\Local\Temp\opencode\`**: `last-wave-grounded-wave-{all-rigs,locomotion,poses,controls-gait,gait-views}-verification.json`, `last-wave-grounded-{companion,vehicles}-verification.json`, `last-wave-seated-vehicle-calibration-verification.json`, `last-wave-final-wave-{world,flow,recovery,crowd,audio,touch}-verification.json`, their PNG/contact sheets and `last-wave-{grounded,final}-capture-index.json`. `last-wave-artifact-verification-pre-build.json` retains earlier deployment hashes for reconciliation. These harnesses/evidence are workspace-local; repository checks and the manual route are portable to a fresh clone.

The **2026-11-10** refresh is recorded in **`last-wave-closeout-wave-flow-verification.json`**, its **14 `last-wave-closeout-wave-flow-*.png` captures**, and **`last-wave-artifact-verification.json`** in the same directory.

### Manual acceptance, limitations, and next action

1. Launch and play the café through belongings, actual control practice, pedestrian directions, officer, two passes and queue. Inspect the expanded streets, cars/drivers and relaxed walking from front/side; try walking, sprinting, stopping, diagonal movement, orbit, zoom and jumping. Check traffic yielding and open entrance barriers.
2. Enter the populated beach. Walk both wings, boardwalk/furniture aisles and supported shallows; inspect feet, relaxed hands, swimmers and water. Complete friend, drinks and shoreline discoveries in any order. Confirm the warning waits for **Continue story**.
3. Save the calm beach, then read all four warning beats. Test sound/CC/steady controls and **Skip to evacuation**. Turn inland, follow green arrows through Z=0 and the dune approach, and climb the ramp. Check crowd clearance, swimmer transitions, friend separation and final-gate fall.
4. Watch the rigged fall, ground-level figure, eyelid closure and black loading. Try advancing directly to blink and skipping to the ending. Confirm no player body obscures the viewpoint and all ending buttons are usable.
5. Save after-blackout, restart/reload and explicitly Load. Close the menu to recover the ending. Replay the wave, return to the calm beach, save during evacuation, and load again; earlier quests/items/discoveries remain, mid-wave saves restart safely, and only explicit saving replaces the slot. Exercise failed storage/reconstruction and retry.
6. Open journal/checkpoint during evacuation; switch tabs/focus and exercise developer pause/slow motion. Motion, physics and sound must resume from the same state. Block audio resume once and recover through sound retry, with readable captions throughout.
7. Repeat on physical desktop/mobile and gamepad, including narrow portrait/landscape, ≥44 px controls, backed sound-failure text, right-look/left-move gestures and touch evacuation. Record frame-time/memory and hardware audio observations under **LW-F002**.

**Unverified:** physical devices/gamepads, Firefox/Safari, hardware audio output/quality, sustained representative frame-time/memory budgets, low-frame-rate collision and live HMR. Browser automation was muted and used headless Chrome/touch emulation. The beach has ambient swimming and empty loungers; player swimming/seating and carried-drink animation remain future work. The implemented story ends at blackout.

**Next concrete action:** complete **LW-F002** physical-device/browser/audio/performance acceptance with this route. The next selectable story work is a separate hospital-awakening/investigation task, starting from the version-5 **after-blackout** boundary and the preserved Episode 1 design source.

## Deferred backlog

The unchecked roadmap items remain future work. Their module boundaries are recorded in [ARCHITECTURE.md](ARCHITECTURE.md). The foundation includes the expanded Tideline/open street, populated beach and wave/evacuation through recoverable blackout, with version-5 checkpoints. LW-S002 supplies tutorials/admission; LW-S003 the relaxed beach interval; LW-S004 its explicit continuation. Hospital, Kiroween City, multiplayer and backend work follow their own milestones.

## Completion protocol

After each task, record its ID, owner, status, files/decisions, exact verification commands and outcomes, outstanding limitations, and the next concrete action here. Update architecture for changed ownership/contracts. Keep narrative changes in the design references. Mark unchecked behavior explicitly so the next contributor can continue immediately.

## LW-UI001 — Cinematic Forest Login Experience

Owner: **Lead game engineering**. Priority: **P1**. Dependency: existing LW-S004 foundation and supplied login brief/assets. Status: **Revised voiced entrance and doorway fix implemented; automated acceptance passed. Audible/acting review and physical-device acceptance remain open**. Speech is bundled neural synthesis; the TV retains its separate original human recording.

### Current revision — voice, action, automatic entry and café doorway

- [x] Removed the Launch game requirement. The forest opens automatically in the single AppBase; only its two shared rigs load initially. Continue locally prepares the rest of the game set, reusing those assets, before constructing Tideline. Startup and local-entry failures retain retry.
- [x] Replaced caption-only dialogue and unreliable browser voice choice with a synchronized 44-second MP3: explicit **am_michael male / af_bella female** Kokoro neural voices. Source script, individual PCM lines, model hashes, Apache-2.0 weights/license and MIT offline tool provenance are retained. No speech-generation package ships in the browser.
- [x] Added in-scene Play with sound / Watch muted recovery for browser autoplay policy. Dialogue, captions and animation follow actual media time when audible; skip, replay, mute, focus pause/resume and cleanup stay coordinated. Returning/reduced-motion visits reach the board; the new `last-wave.forest-seen.v2` lets earlier silent-intro viewers see the revision.
- [x] Expanded selected supplied scenery from nine to **32 calibrated models**: varied trees/bare trees, grass, rocks, bushes, fences, coffin, graves/slabs, pumpkins, lantern poles, candles and skulls. Added leaf-litter ground, gentle tree sway, lantern glow, authored camera travel/close-ups, speaking gestures, look-up, duck/startle and exit/look-back action. Phone/spotlight use the real left hand and correct local light direction.
- [x] Eye pairs and bats share measured anchors. Curved flights start at those exact positions, with near-camera and deeper paths. A dedicated impact, wings and cry coincide with the **24-second** burst; the camera recoils with the performers.
- [x] Fixed the solid friend's café route ending in the door lane. `CAFE_OUTSIDE_WAIT` is beside the exit; the street route continues from that same mark. Player movement remains physical. The browser loads the departure checkpoint, chooses Head outside and uses actual W input to walk beyond Z=7.1 while the friend clears the passage.
- [x] Organized originals, runtime assets, voice sources and generated evidence; updated architecture, credits and continuation notes. ESLint excludes ignored offline source-tool dependencies. Existing S004 changes remain intact and uncommitted.

Current runtime payload: **35 files / 8,106,010 bytes** (32 scenery GLBs, one eight-clip animation GLB, ambience WAV, story MP3). Desktop uses 42 background trees / 20 bats; mobile uses 26 / 12, plus four foreground trees. No runtime dependency was added. The unlicensed standalone wind MP3 remains preserved only. The full city/beach game set is deferred until local entry.

Current verification, supported **Node 22.23.4**, production preview on port **4180**, muted isolated Chrome:

- `pnpm test`: **109/109 passed**, including dialogue PCM/cue checks, explicit voice assignments, shared scare timing, eye-origin flight paths and doorway clearance/route continuity.
- `pnpm typecheck`, `pnpm lint`, `pnpm build`: passed. Windows sandbox subprocess/read limitations required supported-Node checks outside the sandbox; offline voice tools remain excluded from lint scope.
- `node scripts/verify-forest.mjs`: **22/22 groups passed**, **zero unexpected console/shader/network issues**. Covers automatic startup/deferred assets, real female/male media decoding and nonzero analyser output, scare impact, focus resume, animated joints/hand attachment, timeline/forms, mute/replay/skip, portrait/landscape, café handoff/resource cleanup, actual doorway traversal, street/beach checkpoints, teardown, returning/reduced-motion visits and deliberate missing-scenery recovery. Expected injected loader failures are recorded separately. The isolated browser closed in `finally`.
- Evidence: `verification.local/forest/report.json` and numbered PNGs. Forest walking/eyes/bat/foreground captures were visually reviewed. Browser sound was muted by project policy: analyser evidence proves decoded signal, not hardware listening or a subjective naturalness rating.
- Source/output audit: **39/39 SHA-256 records passed**; **35/35 deployed forest files match** the prepared runtime files. Scoped Prettier and `git diff --check` passed; the existing full-repository lockfile formatting limitation remains. The doorway capture shows the player beyond the clear exit.

**Next action:** review the audible voices/mix and acting with the user, then finish LW-F002 hardware audio, physical touch/gamepad, Firefox/Safari and representative frame-time/memory checks. Stylized supplied models remain stylized; no photorealistic or human-actor claim is made. Account integration and hospital continuation remain separate milestones.

### First-pass implementation record (superseded by the revision above)

### Original implemented work

- [x] Inspected bootstrap, scene replacement, controller/camera, rig calibration/animation, shared asset loading, local saves, tests and current story status. The brief's S003/S004 assumptions were outdated; S004 and its after-blackout ending remain intact.
- [x] Added an actual 3D forest to the existing AppBase, before gameplay construction. The initial Launch game gate remains; there is no second renderer/application and no new gameplay checkpoint or chapter.
- [x] Added a deterministic 35-second, six-phase timeline: darkness, unidentified figures, eyes, spatial bat scare, forest reveal, chain-hung signboard descent/settling. Visible Skip intro, Escape, replay, returning visits and reduced motion lead to the same interactive form.
- [x] Reused two calibrated Quaternius rigs and existing Halloween wordmark. Prepared compatible torch idle, crouch and startle clips plus speed-matched phone walking; the source torch uses the **left** arm. Phone and spotlight attach to that actual hand. Clips bind to existing paths without scaling bones or duplicating character geometry.
- [x] Added trees, rocks/bushes, uneven ground mounds, leaves, skulls, gravestones, lantern, pumpkins, webs, low mist, physical eye glints and bounded animated bats. Cold/desaturated moonlight contrasts with local orange light. Mist/lantern motion continues behind the settled form; reduced motion stays steady.
- [x] Added real HTML labels/inputs, autocomplete, password visibility, keyboard focus, status feedback, sign-in/account-creation boundary, touch-sized local entry and scrollable narrow/short layouts. No credentials, fake sessions, invented endpoints or browser secrets were added.
- [x] Kept **Continue locally** functional through the existing fresh café route; explicit checkpoint loading retains saved area/progress. No authentication backend exists: sign-in and account creation clearly report that accounts are not connected. A typed async adapter is ready for a real service.
- [x] Added opt-in TuneSeeker ambience, spatial synthesized footsteps and restrained generated tension cues. Muting, focus/background/zero-time pause and destruction release audio. Captions carry dialogue; blocked audio never prevents entry.
- [x] Added graceful scenery-load fallback, game-entry retry, resource/listener cleanup and restoration of ambient/fog settings. Fixed missing normals in procedural effects and enabled the shared gameplay camera's scene-color texture required by the existing Porsche lights.
- [x] Organized the supplied files under `asset-library/forest/originals/`, preserving their bytes and recording SHA-256 hashes. Added preparation, calibration/inspection, licenses and shipped credits. Runtime assets are separated under `public/assets/forest/`.
- [x] Updated architecture, README and continuation context. No pre-existing S004 work was reverted or committed.

### Assets and performance

| Item                                                           | Source/license                                           | Runtime use                                                          |
| -------------------------------------------------------------- | -------------------------------------------------------- | -------------------------------------------------------------------- |
| Three tree variants, rock, bush                                | Supplied KayKit Forest Nature Pack; included CC0 license | Five self-contained GLBs; palette saturation reduced to 25%          |
| Pumpkin lantern, gravestone, lantern, cat skull                | Supplied Asset Quest Halloween Kit; included CC0 license | Four selected static FBX meshes converted to calibrated GLBs         |
| Forest ambience 05 (`802063`)                                  | Supplied TuneSeeker Freesound pack; included CC0 license | One looping WAV, loaded only after explicit sound activation         |
| Two unidentified figures                                       | Existing Quaternius patronBeard/patronLong rigs; CC0     | Shared existing geometry/materials                                   |
| Torch/crouch/startle/phone-walk tracks                         | Existing Quaternius Universal Animation Library; CC0     | One animation-only GLB; phone-arm tracks retimed to walking duration |
| Bats, webs, leaves, mounds, phone, signboard and cue synthesis | Project-created                                          | Bounded procedural meshes, DOM/CSS board and Web Audio               |
| Standalone fronbondi wind MP3                                  | No accompanying license record                           | Preserved only; not deployed                                         |

The **11 new runtime files total 5,603,376 bytes**. No runtime dependencies were added. Mobile uses 26 background trees, 12 bats and four mist volumes; desktop uses 42, 20 and seven respectively. Only desktop moonlight casts a 1024-pixel shadow map; pumpkin and phone lights do not cast shadows. Imported meshes/materials are reused between instances and entry-owned containers unload on handoff. Existing shared game preloading remains approximately 30.7 MB before entry; deferring unrelated city/beach assets is a later loading optimization. No representative-device frame budget is claimed.

References: supplied [PlayCanvas ESM scripts directory](https://github.com/playcanvas/engine/tree/main/scripts/esm), installed **2.23.3** script sources/declarations, existing project scene/animation/asset conventions. Main-branch APIs were not blindly copied into the installed version.

### Verification record — 2026-11-10

Environment: Windows, portable **Node 22.23.4**, pnpm **10.32.1**, PlayCanvas **2.23.3**, muted isolated headless **Chrome 156.0.8078.80**. Final production preview: `http://127.0.0.1:4180/`.

- `pnpm test` — **104/104 passed**, including four new tests for timeline phases/completion, skip equivalence/replay, pause/disposed callbacks and denied/preference storage isolation. Existing save/migration, street, beach and wave tests remain passing. The sandbox initially blocked Node test subprocesses; the unrestricted supported-Node run passed.
- `pnpm typecheck`, `pnpm lint`, `pnpm build` — passed. Vite build/server subprocesses required running outside the Windows sandbox after `spawn EPERM`.
- `scripts/verify-forest.mjs` — **17/17 production browser groups passed**: launch/single-Engine gate; real rig-joint motion; actual hand attachment; full timeline/focus/checkpoint isolation; password/account boundary; explicit sound/mute; replay/scare skip; portrait/landscape; café handoff/resource release; street checkpoint; beach checkpoint; clean console/network; teardown; returning visit; reduced motion; blocked-asset fallback/local entry.
- **Zero unexpected console, shader or network issues** through normal, returning and reduced-motion routes. The separate deliberate fault-injection stage blocks forest GLB requests and records its expected loader/network diagnostics. Intentional canceled media requests during scene replacement are excluded from failure counts.
- Captured **16 final views**: all cinematic phases plus skipped state, mobile/landscape, café, street/beach checkpoints, reduced motion and fallback. Inspected captures for framing, form readability and clipping, scene visibility, eyes/bats and crouch. The isolated browser closes in the runner's `finally` block.
- Scoped Prettier and diff whitespace checks passed. Full-repository formatting retains the previously recorded `pnpm-lock.yaml` limitation. Reviewed the task-owned source and integration diff against the pre-existing S004 worktree.

Evidence: `verification.local/forest/report.json` and numbered PNGs, intentionally ignored by Git. The committed runner reads the checked-in Engine devtools hook. Original/output hashes and decoded inspections are in `asset-library/forest/`.

Asset audit: **15/15 source/output SHA-256 records** passed; all **11 deployed runtime files** match the prepared originals byte-for-byte.

Portable browser command after starting a muted isolated Chrome on CDP 9223 and a production preview:

```powershell
$env:GAME_URL = 'http://127.0.0.1:4180/'
node scripts/verify-forest.mjs
```

The runner clears only the forest-seen preference for its first-visit case, temporarily loads checkpoint fixtures, then restores the original checkpoint before teardown. Use an isolated browser profile; never run this against an active player's session.

### Original remaining work and manual route (historical)

- [x] Superseded: bundled licensed-model neural dialogue, cry, wings and impact are implemented in the current revision above.
- [ ] Verify audible mix, real phone/foot contact through full gait cycles, startle acting, low-end device frame time/memory, physical touch/gamepad and Firefox/Safari under LW-F002. Screen-reader/password-manager behavior is structurally supported but has not been certified with assistive technology.
- [ ] Re-run earlier complete evacuation suites with the new entry handled by the harness; this task rechecked café entry and street/beach checkpoint loading, not every previous 116-check wave/browser case. All repository wave/save regressions passed.

Current manual route: automatic forest → Play with sound or Watch muted → watch/Skip intro (or Escape) → Tab through labels/password toggle → confirm unavailable account feedback → Continue locally → Play story. Test P/Load for an existing checkpoint; return/reload should show the settled board, Replay should restart the prologue. Try reduced motion, denied storage, offline/missing forest models, portrait and short landscape, and blur/refocus with sound enabled. After belongings and movement/look practice, choose Head outside and walk through the doorway; the friend waits beside it. The canonical story still starts at the café and ends at the S004 blackout.

**Next action:** complete the audible/acting review and physical-device acceptance described in the current revision above. Keep LW-UI001 open for those manual checks. Account/backend work remains a separate persistent-backend milestone; hospital continuation remains a separate story task.

## LW-A004 — Supplied "New FIles" models, crowds, free flow and sign-in changes — 2026-11-10 (in progress)

- [x] All 37 unique supplied GLBs prepared into `public/assets/models/` (~40 MB) and placed. Licences are in `docs/ASSET_LICENSES.md`; credits were regenerated in `public/assets/credits.html`.
- [x] Street: 11 house/shop models, 45 walkers plus 10 road crossers, 6 refreshment kiosks, buses, pickups and patrol cars, carried model umbrellas, uniformed officer, patrol car and new ticket booth.
- [x] Beach: 240 m wide, sushi booth, set pieces and 561 additional people. The wave starts by itself 6 s after the third discovery, and its warning beats auto-advance.
- [x] Sign-in: **SIGN IN** button; the intro plays on every load, and skipping offers "Always skip / Just this time". The animated bat, headstone and graveyard extras are added.
- [x] `npx tsc --noEmit` passed; `pnpm test` 116/116 passed (Node 22.20.0).
- [ ] Lint/format, `pnpm build`, browser acceptance, performance, `verify-forest.mjs` update, commercial-build file exclusion and doc refreshes are still open.

Next action: follow `docs/LW-A004-HANDOFF.md` §4, steps 1–11.

### LW-A004 continuation review - 2026-11-12

- [x] Reviewed handoff against actual code; corrected the submit button from ENTER THE FOREST to SIGN IN. Preserved all incoming worktree changes; no commit made.
- [x] Node **22.23.4** / pnpm **10.32.1**: **116/116 tests**, TypeScript and ESLint passed. The initial sandbox EPERM failures were environment restrictions; the approved process-capable rerun passed.
- [x] Full production and commercial production builds passed. Added manifest-driven NC output exclusion to Vite. Added `scripts/verify-model-output.mjs`; full **37/37** and commercial **32/32** sizes/SHA-256 passed, with no extra files. Final commercial build includes the sign-in and crowd changes. The source models remain intact.
- [x] Updated forest runner for skip choice/persistence and catalogue-derived container count. Scare RMS samples multiple frames at the unchanged threshold; dialog clicks wait for their entrance animation. Performance capture leaves beach discoveries incomplete to prevent auto-wave interruption.
- [x] Baseline full production browser acceptance: **23/23 groups**, zero unexpected issues; injected missing-scenery errors recorded separately. Real keyboard doorway movement, street/beach checkpoint loading, forest teardown and preferences passed. Browser ran muted and closed in finally. Baseline report and performance are under `verification.local/forest/baseline-*.json`.
- [x] Baseline: all **561** additional rigs spawn, **350 visible / 54 animated**, **132.16 ms mean / 156.20 ms p95**, about **7.6 FPS**, **1,954 draw calls** at 1440 x 1000. Reduced visibility/animation ranges **92/34 -> 60/24 m**, retaining the full population. Repeat result follows below.
- [x] Refreshed ARCHITECTURE, AGENT_CONTEXT, AGENTS, assets README and handoff section 5 with ownership, policy, counts, reproduction and limitations. Source/output metadata reports **41,764,596 bytes** for the 37 added GLBs.
- [ ] Close-up moving calibration: bat heading, bus heading, seated/lying contact, carried umbrellas, vendor facing and lawns. Reviewed actual sign-in/arrival screenshots, which do not establish every calibration.
- [ ] Expanded crowd automatic warning/evacuation through blackout, recovery and collision acceptance. The forest suite's incomplete beach fixture intentionally does not trigger danger. Older S004 results are historical.
- [ ] Physical-device performance and lower-end browser memory. Headless frame measurements are observations, not target-device acceptance.
- [ ] Older version-5 positions newly blocked by kiosks/camps remain rejected; versions 1-4 keep their existing migration. Far-wing companion navigation beyond |x|=58 remains unverified. Static officer/no new vehicle wheel spin or drivers/straight-line extra-crowd evacuation remain documented limitations.

Reproduce with `docs/LW-A004-HANDOFF.md` section 5. **Next action:** finish targeted moving calibration and expanded-crowd wave acceptance, then decide the version-5 geometry migration and target-device population budget. Do not implement hospital scenes.

Tuned population measurement (first complete tuned pass): **561 spawned / 165 visible / 15 animated**, **87.67 ms mean / 117.40 ms p95**, about **11.4 FPS**, **1,791 draw calls**. A subsequent wave-smoke run measured **78.80 ms mean / 89.90 ms p95**, about **12.7 FPS**, **1,801 draw calls**. The visibility reduction helps this host but does not meet a 30/60 FPS budget. Preserve both samples; do not interpret host variation as a guaranteed improvement.

The expanded-crowd smoke passed automatic discovery-complete warning, automatic warning-to-evacuation, running crowd mode, and the recoverable blackout ending using teleported route gates. This is state integration evidence, not physical traversal/collision acceptance. A later teardown error in that run came from destroying the Engine during optional login GLB loading; the runner now drains registered pending assets before normal teardown. Destruction during in-flight loading remains uncertified. Full final rerun status follows below.

Change explanations and the verified control/data flow are in `docs/LW-A004-CONTINUATION.md`.

Final tuned full-build rerun: **26/26 browser groups passed**, **zero unexpected issues**, injected missing-scenery failures separated, isolated muted browser closed. Added state smoke verifies auto-warning, auto-evacuation and the recoverable ending with teleported gates. Latest measurement: **561 spawned / 165 visible / 15 animated**, **100.63 ms mean / 115.70 ms p95**, about **9.9 FPS**, **1,781 draw calls**. Final evidence: `verification.local/forest/report.json`, `beach-performance.json`, captures 18-21; preserved pre-smoke tuned evidence: `tuned-report.json` and `tuned-beach-performance.json`. The 79-101 ms tuned range confirms host variability; physical-device performance remains open.

Final scoped Prettier passed across src/tests/scripts/docs, credits/assets README, AGENTS and both configuration files; ESLint and TypeScript passed. Repository-wide `pnpm fmt` initially hit sandbox EPERM in ignored source tools; the approved read-capable rerun found the edited docs plus the existing `pnpm-lock.yaml` formatting issue. Edited docs were formatted afterward; the lockfile is unchanged. `git diff --check` passed. No commit was made. LW-A004 remains in progress for the explicitly unchecked calibration, physical traversal, performance and save-position limitations above.

## LW-A005 - Neighborhood, umbrella grip, Halloween and GitHub readiness - 2026-11-12

- [x] Fixed carried umbrellas: masked right-arm/finger holding layer from the existing compatible driving clip, finger grip anchoring, upright heading, canopy footprint 1.15 -> 1.5 m and visual offset -0.12 -> -0.08 m. Briefcases retain wrist attachment. Actual four-design views were inspected.
- [x] Added six near-route supplied-building placements (18 -> **24**). Modern/American houses immediately east of Tideline, Low-Poly Street House across the road, Small House at East Residences, House behind Tideline and Country/Old houses west of it make the supplied set visible during exploration. All nine house assets/two shop assets remain used. Lugin/Stoll is an authored cutaway pair, retained at Marina Homes rather than promoted onto the main approach.
- [x] Added **four walk-in restaurants** with shared shell/furniture collision data, open 2.8 m doors, three tables/six chairs each, cups, plants, counters/coffee machines, pendant lights, exterior OPEN/title signs and interior menus. They replace existing solid facades; no new map loading, quest, transaction or story scene is introduced. The existing city footprint is sufficient; route/admission/beach coordinates are unchanged.
- [x] Confirmed with the user: Halloween enhancement targets the **forest sign-in entrance**. Desktop now has **34 pumpkins / four skeletons / seven imported and six procedural cobwebs**, plus warmer glow pools/denser mist. Fewer extra pumpkins on mobile; existing reduced-motion controls remain. Actual sign-in capture was inspected.
- [x] Fixed fast local entry: optional forest loading is sequenced before game asset loading, avoiding an installed Engine AssetListLoader shared-handler cleanup overlap observed during cold-entry verification. The cinematic remains non-blocking on optional scenery.
- [x] Re-read **11/11 original house/shop GLBs**, verified original SHA-256 against the manifest and embedded **CC BY 4.0** author/title/source records. Existing credits are retained. Live Sketchfab model/API access was 403/inaccessible, so this is a preserved-download metadata/hash verification, not a fresh online ownership certification. Exact sources remain in ASSET_LICENSES.
- [x] Expanded `.gitignore` for temporary builds, evidence and incoming/download/temp directories; kept prepared runtime public assets versioned. No currently tracked file matches the ignore list. Largest eligible file **8,768,292 bytes**; largest reachable historical blob **18,681,569 bytes**; none reach GitHub's 50 MiB warning or 100 MiB block threshold. Existing ignored originals remain on disk. No history rewrite/commit/push performed.
- [x] Expanded formatting exclusions for preserved offline libraries/generated evidence. The pnpm-generated lockfile is excluded from Prettier to prevent a roughly 8,700-line formatting-only rewrite; an attempted format was semantically compared with PyYAML, then restored byte-for-byte. Dependency data/lockfile are unchanged.
- [x] Supported **Node 22.23.4 / pnpm 10.32.1**: **117/117 tests passed**, including clear restaurant doorway/aisle and solid wall/furniture probes. ESLint and TypeScript passed. Full and commercial production builds passed; output filename/size/SHA-256 audits passed **37 full / 32 commercial** models.
- [x] Furnished production neighborhood browser pass: **8/8 groups**, zero unexpected issues, muted isolated Chrome closed. Real W/S keyboard entry AND exit passed for Sunrise Bakehouse, Salt & Citrus, Harbor Noodles and Marigold Kitchen. Across **72 samples / 18 walking phases / four umbrella designs**, grip tracking error was zero and sampled canopy clearance above the estimated head crown was at least **0.192 m**; non-root leg joints moved. Near-route home instances and rendered captures were checked. Final placement-only rebuild refresh is recorded below.

Evidence: `verification.local/neighborhood/report.json`, `measurements.json`, `walking-clearance.json`, entrance/grip/front/restaurant interior/house/route PNGs; `verification.local/house-license-audit.json`. Source walkthrough, changes and reproduction: `docs/LW-A005-HANDOFF.md`. GitHub staging/push instructions and size/history review: `docs/GITHUB_PUSH.md`. Architecture, agent context, root instructions, README and asset notes were refreshed.

Limits: targeted browser testing uses staged pedestrian positions and hides traffic for controlled doorway/umbrella measurements; it does not certify every live traffic/NPC encounter, device or screen size. Restaurant door traversal uses real input/physics, with teleport only to each test's exterior starting point. Restaurants are furnished exploration spaces, with no new serving/purchase/NPC dialogue system. Existing beach performance/expanded-wave physical collision, static officer/supplied wheel-driver limits and prior A004 version-5 camp/kiosk conflicts remain open. Destruction during in-flight GLB parsing is not certified. No hospital content was added.

Next action: review/stage the documented changes for GitHub, then continue LW-A004/LW-F002 performance and physical-device acceptance. Do not ignore required runtime GLBs or rewrite history merely to reduce local `.git` size.

LW-A005 final release refresh: final Small House approach placement/sign attachment build passed **8/8 neighborhood browser groups** again, with zero unexpected issues and browser closure. Full and commercial builds/output audits passed **37/32** models. Final ESLint, TypeScript and **repository-wide `pnpm fmt` passed** (read-capable execution; pnpm-generated lockfile is intentionally excluded). `git -c core.autocrlf=false diff --check` passed; the lockfile has no diff. No tracked ignored files were found. Reviewed final forest, lit restaurant/menu/sign, umbrella and house-route captures. All verification servers started for this task were stopped after checking; the working tree is ready for user staging/review on branch `main`, with no commit or push performed.

## LW-S005 - Continuous evacuation and living beach

- [x] Start warning automatically after three unpaused seconds once all three discoveries complete; remove Next/Skip from warning and fall/blackout. Preserve player-controlled running and existing focus/modal pause safeguards.
- [x] Add continuous curved stroller motion/acceleration, moving-character animation, game-clock ball release, shared wave/tide buoyancy and traveling foam.
- [x] Add two mounted animated horses, two quad bikes with riders/rotating wheels and two offshore fast boats, including game pause and warning escape behavior.
- [x] Record four CC0 prepared assets, source/output hashes, original adaptations, in-game credits and reproducible offline preparation. Keep runtime assets versioned and raw/evidence/build outputs ignored.
- [x] Verification: 120/120 tests, lint, typecheck, full/commercial production builds; model output audits 37/32 plus four CC0 activity assets each. Focused production browser: **7/7 groups passed, zero runtime/network issues**, with six rider views inspected. Report/captures: `verification.local/beach-life/`. Headless rendering sample: **196.765 ms mean (~5.08 fps), 1,718 draw calls**, simulation frozen; smooth target-device play remains unresolved.

See [LW-S005-HANDOFF](LW-S005-HANDOFF.md) for exact ownership, before/after behavior, reproduction and limitations. Full forest suite was updated but not repeated. Hardware performance and physical-device acceptance remain open; no hospital continuation or Git push is included.

## LW-UI002 - Intro dialogue and red-eyed bat approach

Requested and implemented 2026-11-13.

- [x] Removed the requested word from actual speech and subtitles. The man now says **"They're just bats!"**. Rebuilt the full 44-second offline Kokoro/foley mix with the same male/female voices, 24-second scare and original licensed footsteps. New cue ends at 26.934 seconds; MP3 remains 705,558 bytes and the test fixture records its current SHA-256. No runtime TTS or dependency added.
- [x] Added checked-in `scripts/forest-dialogue.script.json` as the audio generator's canonical input, so future regeneration retains the edit instead of depending on ignored source-library text.
- [x] Changed stationary watcher glints from yellow-green to larger, unlit red emissive eyes. Added pooled eye pairs that follow the live bat path and heading during the burst. Works with supplied bats and the commercial procedural fallback; no new asset/license required. Repeated playback reuses entities and reduced-motion suppresses flights.
- [x] Replaced the paths that scattered backward into the woods with forward exits; shared Bezier controls pass above the ducking figures before the flock fans out. Source eye anchors and synchronized 24-second launch remain unchanged.
- [x] Updated bat-path regression coverage for every bat's approach to the figures. Focused `scripts/verify-forest-scare.mjs` covers decoded speech, captions, synchronized scare, focus recovery, replay, rig movement, hand attachment and red eye flights; muted isolated browser closes in finally.

Exact representative replacements: `ForestEffects.ts` changed `glow.emissive.set(0.55, 0.64, 0.28)` to `glow.emissive.set(3, 0.008, 0.003)` and adds `glow.useLighting = false`. Eye scale changed from `(0.045, 0.026, 0.035)` to `(0.075, 0.045, 0.055)`. `forestScare.ts` changed the first curve control from `[origin[0] + (index % 2 ? 0.9 : -0.8), origin[1] + 1.5, origin[2] + 2.2]` to `[-1.4 + (index % 3) * 0.25, 1.9, 1.2]`, and the second from `[end[0] * 0.6, end[1] + 1.7, end[2] * 0.5]` to `[-1.3 + (index % 4) * 0.4, 1.95, 1.8]`. The generator now reads `(ROOT / 'scripts/forest-dialogue.script.json')` instead of `(LIB / 'dialogue-script.json')`.

Verification: the repository checks, standard/commercial builds and supported muted five-floor browser run are recorded in the immediately following 2026-12-01 closeout. No other story scene or checkpoint contract changed. No commit or push performed.

## LW-AUTH001 / LW-HAL001 / LW-PERF001 - Online saves, South Ward Halloween and beach profiling (2026-12-01)

- [x] Added optional email registration/sign-in at the existing forest login, sign-out, and a typed `OnlineAccount` adapter using Supabase Auth REST. Added the RLS-owned `player_checkpoints` table and bounded save/delete RPCs for Episode 1 version 5 and Episode 2 version 1. Manual save writes the existing local slot first and syncs to the account; signed-in load prefers a valid cloud save and falls back to a valid local copy on provider/network/validation failure. Guests retain local-only play. Only the Supabase project URL and publishable/anon key are browser configuration; the service-role key is never exposed.
- [x] Added scene-owned static Halloween dressing in `HospitalHalloween.ts`: 28 added pumpkins, 12 hanging bats, 18 bunting flags, 20 web spokes and six candle accents **per wing per streamed floor**. Compact layout uses 12 pumpkins and six bats per wing. Every decoration is in a static batch group; the new roots contain no collisions or rigidbodies. Bed/clue anchors, map and route geometry are unchanged.
- [x] Reduced repeated work in `BeachLife.update` by creating each frame's walker blocker list once and using squared distance for the unchanged 1.1 m obstruction threshold. The 9-group muted production beach-life browser run passed. In matched route/scene headless samples (561 logical / 80 visible and spawned rigs / 15 animated / 1,324 draws), frame time was **48.14 ms mean / 63.10 ms p95 before**, then **30.94 / 45.70 after**. Timing is emulated-browser evidence, not physical-device performance acceptance.
- [x] `.kiro` verification: `node scripts/kiro-workflow.mjs verify` passed TypeScript, repository ESLint and **162/162 tests**. `pnpm build -- --outDir dist-final-verification` and `VITE_ASSET_POLICY=commercial pnpm build -- --outDir dist-commercial-final-verification` passed. The muted two-client `scripts/verify-kiro-ui.mjs` production run completed all five floors, reciprocal clues, final reunion, dual surge and escape, with zero unexpected browser/network issues. Final floor sample: 568 draws, 16.7 ms, 1,947 render components and 166 loaded resources; headless only. Screenshots and trace remain under ignored `verification.local/kiro/`.

Limits: no Supabase project or credentials were available. The SQL migration was not applied to a hosted database; provider email confirmation, account isolation against a real service, remote save restore, deployment and WAN TURN are unverified. Physical-device rendering/input/performance remain open. The first-ward screenshot keeps the wristband prompt and map readable but frames only two nearby lanterns; the seasonal set is distributed across the full streamed ward. A stale ignored smoke harness was not used as acceptance; the supported five-floor Kiro browser runner passed.

Free-demo deployment is feasible with Vercel static hosting, a Render WebSocket service for Colyseus, and Supabase Auth/Postgres, subject to current quotas and service configuration. Render free services sleep after 15 minutes idle and its free Postgres expires after 30 days; Supabase free projects may pause after one week inactive. TURN relay traffic can incur usage charges (Cloudflare currently prices standalone TURN at $0.05 per real-time GB outbound), so an all-traffic-free promise is not made. See the current official [Render free-service limits](https://render.com/docs/free), [Supabase pricing](https://supabase.com/pricing), and [Cloudflare TURN pricing](https://developers.cloudflare.com/realtime/turn/).

Next action: create/configure the Supabase project, apply the versioned migration, set only the project URL and publishable key in the browser build environment, then deploy the static client and Colyseus server. Configure server-only Nest/PostgreSQL and TURN values separately, and verify email confirmation, owner-bound save/load across browsers, cold starts, WAN voice, quotas and billing before calling the online stack accepted. No deployment, commit or push was performed.

## LW-LOGIN001 - Required online sign-in entry (2026-12-02)

- [x] Removed the separate “Continue locally” button and the guest-entry fallback. The forest form is the only game-entry action: configured accounts sign in/register and proceed after success; an existing session gets “Enter game.” If sign-in cannot reach the account service, the form remains usable and shows generic retry guidance without exposing setup/configuration details. Signed-in players retain local checkpoint fallback.
- [x] Updated the Kiro requirement and current architecture/story handoffs. Existing browser walkthrough scripts target the primary form but do not yet inject account credentials, so they are not runnable for authenticated acceptance until a test project/account and credential path are configured. The “Just this time” intro-skip choice remains separate.

Verification: `pnpm typecheck`, `pnpm lint`, focused Prettier checks, and `pnpm build -- --outDir dist-live-ui-verification` passed. A source scan confirmed no player-facing configuration/setup message remains. Browser acceptance requires a configured test Supabase project/account and was not run. Next action: configure the Supabase project and test registration, sign-in, cloud sync and signed-in local fallback. No deployment, commit or push was performed.

## LW-LOGIN002 - Development sign-in preview (2026-12-02)

- [x] When Supabase is absent in Vite development mode, accept a valid email and password of at least eight characters through the normal Sign In button and enter the existing local game flow. No fake online session is created; saves remain local. Registration still requires the real account service.
- [x] The bypass is guarded by `import.meta.env.DEV`, so production builds retain required Supabase authentication.

Verification: `pnpm typecheck`, `pnpm lint`, focused Prettier checks for `ForestLogin.ts` and the Kiro spec, and `pnpm build -- --outDir dist-signin-preview-verification` passed. The bundle is a production build, so the `import.meta.env.DEV` demo path is disabled. No browser run or automated tests were requested/performed. A broader Prettier check flags four edited legacy Markdown documents; they were not globally reformatted to avoid unrelated documentation churn. No deployment, commit or push was performed.

## LW-HOSP-DESC001 - Start Episode Two on floor 5 and descend to ground floor (2026-12-02)

- [x] Changed the displayed hospital route so both patients wake on physical floor 5 and descend through floors 4, 3, 2 and 1. Floor 1 is labeled ground/bottom floor and gates the first reunion, dual-circuit surge and exit.
- [x] Mapped existing zero-based server stage indexes to physical floor labels without changing progression or checkpoint serialization. Updated ward room numbers, clues, phone packets, map labels, interaction hints, stair signage, transition curtain and walkthrough runner output.
- [x] Updated `.kiro/specs/hospital-coop/` requirements/design/tasks and current architecture, agent context and hospital handoff documentation. Kiro task 18 is complete; task 19 tracks the remaining authenticated two-client browser acceptance.

Verification: `pnpm typecheck`, `pnpm lint`, focused Prettier checks for the changed TypeScript/scripts/Kiro spec, `git diff --check`, and `pnpm run build` passed. The first in-sandbox build attempt hit Windows `spawn EPERM`; the approved build rerun completed successfully. Browser acceptance was not run because the runner needs configured test accounts; no automated tests were run. Next action: run the muted authenticated two-client walkthrough from floor 5 to floor 1 and verify the reunion/surge gate there. No deployment, commit or push was performed.
