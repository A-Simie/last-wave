# Implementation Plan

## Overview

Tracks the cooperative five-floor hospital spec, implementation, and verification. Historical details: `docs/TASKS.md` and `docs/FIVE_FLOOR_HOSPITAL_HANDOFF.md`.

## Tasks

- [x] 1. Consolidate blackout-to-lobby flow into one cooperative hospital; preserve Episode One slots and intro visibility.
    - _Requirements: 1, 6_
- [x] 2. Implement five authoritative floors and twelve rooms per wing, floor themes, shuffled clues, streamed geometry and final-floor reunion.
    - _Requirements: 2, 3, 5_
    - Counts include sealed scenic rooms.
- [x] 3. Integrate physical phones, reciprocal evidence, voice/text, reconnect evidence and simultaneous circuit escape.
    - _Requirements: 3, 4, 5_
    - Local voice previously verified; WAN TURN remains open.
- [x] 4. Add Halloween medical dressing, distributed bounded flicker and reduced-motion behavior.
    - _Requirements: 6_
- [x] 5. Provide the game-side bridge to an optional separate backend service.
    - _Requirements: 8_
    - `server/WardApi.mjs` in this repository, covered by `tests/ward-api.test.mjs`; it is a no-op until `WARD_API_URL` is set. The NestJS/PostgreSQL/TURN service itself lives in the sibling `../last-wave-backend` repository, where a build and four tests previously passed; live database, container and relay acceptance remain open and are tracked in `../online-accounts-and-backend/tasks.md` tasks 10, 11 and 14.
- [x] 6. Restore Episode Two Shift configuration to the shared controller values.
    - _Requirements: 7_
    - Source correction implemented; native input acceptance is task 9.
- [x] 7. Complete cafe/beach stall fixes and verify crowd streaming, water updates and route performance.
    - _Requirements: 7_
    - `scripts/verify-beach-life.mjs` passed all 9 groups. The live desktop-emulated 60-frame sample (561 logical people, 80 spawned/visible rigs, 15 animated) improved from 48.14 ms mean / 63.10 ms p95 to 30.94 ms / 45.70 ms after removing repeated blocker-array allocation and replacing the square-root proximity check. Draw calls stayed at 1,324. This is one headless browser run per revision, not physical-device acceptance.
- [x] 8. Run final TypeScript, lint, full tests, standard/commercial builds and two-client five-floor protocol acceptance.
    - _Requirements: 1, 2, 3, 4, 5, 6, 7, 8_
    - `node scripts/kiro-workflow.mjs verify` passed typecheck, repository ESLint and **169/169 tests**. Standard and commercial production builds passed. `scripts/verify-kiro-ui.mjs` passed the muted five-floor two-client walkthrough with no unexpected issues; its final sample was 568 draw calls / 16.7 ms, 1,947 render components and 166 loaded resources.
- [ ] 9. Complete muted production browser walkthrough, native Shift check and cafe/beach smoke test.
    - _Requirements: 1, 2, 3, 4, 5, 6, 7_
    - Muted two-client five-floor walk and all 9 beach-life groups now pass. Native hardware Shift and physical-device checks remain open; synthetic CDP key input is not native-device acceptance.
- [ ] 10. Validate real PostgreSQL migration/concurrency, containers, WAN TURN and physical devices when infrastructure is available.
    - _Requirements: 4, 8_
    - Docker engine was stopped; no public deployment performed.
- [x] 11. Finish current handoff and submission evidence with accurate documentation and clean `.kiro/` spec alignment.
    - _Requirements: 8_
    - `.kiro/README.md`, `docs/KIRO_WORKFLOW_COMPARISON.md`, `README.md`, and `.kiro/hooks/` updated for submission; typecheck, ESLint, full test suite, and standard/commercial builds verified.
- [x] 12. Register the workflow hooks in the installed Kiro IDE.
    - _Requirements: 8_
    - Uses `v1` triggers (`SessionStart`, `PreTaskExec`, `PostTaskExec`, `PreCompact`, `PostFileSave`, `PostFileCreate`) across `.kiro/hooks/`, including domain/security test hooks in `domain-and-security.json`. Command actions pass on Node 22+.
- [x] 13. Add online player registration and account-owned Episode 1 / Episode 2 checkpoint sync.
    - _Requirements: 1, 8_
    - Supabase Auth REST plus an RLS-protected Postgres checkpoint migration, required email registration/sign-in UI, cloud save/load/delete integration, and per-account local fallback are implemented. `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are placeholders only; no hosted project, migration, real provider request or public deployment has been configured or verified.
- [ ] 14. Configure and deploy the free demo stack, then verify remote account saves and live voice/TURN.
    - _Requirements: 4, 8_
    - Choose the provider accounts, apply the Supabase migration, configure private deployment environment values and test cold starts, account confirmation, cross-browser save ownership and relay billing before claiming online acceptance.
- [x] 15. Remove unauthenticated guest entry and require online sign-in as the single game-entry action.
    - _Requirements: 1, 8_
    - Configured accounts enter after successful sign-in/registration; the form remains a normal sign-in/register screen while service setup is pending. Per-account local checkpoint fallback remains available after sign-in. No separate guest or “Continue locally” action remains.
- [x] 16. Keep deployment/configuration diagnostics out of player-facing UI.
    - _Requirements: 8_
    - Sign-in, account sync and voice errors use player-facing recovery copy. Build/configuration details remain in developer handoff only; a source scan found no “not configured” copy under `src/` UI messages.
- [x] 17. Support local sign-in flow without bypassing live authentication.
    - _Requirements: 8_
    - In Vite development builds only, a syntactically valid email and password of at least eight characters can enter as a local preview when Supabase is not configured. It does not create an online account or sync checkpoints. Production builds require Supabase Auth and contain no demo sign-in bypass.
- [x] 18. Reverse the hospital's physical route: begin on floor 5, descend to ground floor 1 and complete the surge there.
    - _Requirements: 2, 3, 5_
    - Kept authoritative zero-based stage indexes/checkpoint contracts stable while reversing player-facing floor numbers, transitions, hints, maps and signage. The server's existing final-stage reunion/surge gate now displays on physical floor1.
- [ ] 19. Repeat authenticated two-client browser acceptance for the floor 5 to ground-floor 1 route.
    - _Requirements: 2, 3, 5, 8_
    - The production walkthrough runner reports physical floor numbers and descents. It must be supplied with a configured test account; browser acceptance was not run for the direction correction.
- [x] 20. Start public matchmaking when the Episode Two lobby opens and enter the ward when both players are present.
    - _Requirements: 1, 2_
    - Muted Chrome passed automatic search, waiting, cancellation and reopen. Live clients confirmed the same room, separate wings and preserved roles and clues on reconnect.
- [x] 21. Fix the ward phone's voice startup and verify local media and live room signaling.
    - _Requirements: 3, 4_
    - Two muted Chrome tabs received bidirectional native RTP through the live Colyseus room after staggered microphone consent. The phone runner also covered both consent orders, text and track cleanup. WAN TURN remains open under task 10. [Verification details](../../../docs/TASKS.md#episode-two-public-matchmaking-and-ward-voice-2026-12-03)

## Active bugfix exploration evidence

The expected-red Property 1 baseline for automatic Episode One checkpoints, guarded authenticated entry, and monotonic live-ward progress is recorded under task 1 in `../checkpoint-login-hospital-progress-fix/tasks.md`. The exact Node command exited 1 and reproduced the checkpoint and authoritative server-state defects. The isolated entry navigation and direct `HospitalSession` import branches did not execute; they are recorded as limits, not accepted runtime evidence. No hospital production owner, movement/collision rule, room snapshot contract, or five-floor scope changed.

Task 2's observation-first Property 2 attempt is recorded under the same bugfix plan and in [`docs/TASKS.md`](../../../docs/TASKS.md#checkpoint-entry-and-hospital-progress-preservation-blocked-baseline). Seed `1592639746` established the unfixed raw-slot, account, hospital authority, reconnect and fresh-room baseline. The required command exited 1 with 7/9 passing: generated hospital preservation passed for both roles and all five stages, but one source matcher was over-specific and the isolated entry fixture was blocked by Vite scanning an archived HTML dependency. No production code changed, the failed oracles were not weakened or rerun, and production task 3 remains blocked.