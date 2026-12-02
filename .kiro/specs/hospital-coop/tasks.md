# Hospital cooperative delivery tasks

Imported current implementation status on 2026-11-29. Checked implementation items do not imply all acceptance gates passed. Historical details: `docs/TASKS.md` and `docs/FIVE_FLOOR_HOSPITAL_HANDOFF.md`.

- [x] 1. Consolidate blackout-to-lobby flow into one cooperative hospital; preserve Episode One slots and intro visibility.
    - Requirements: R1, R6.
- [x] 2. Implement five authoritative floors and twelve rooms per wing, floor themes, shuffled clues, streamed geometry and top-floor reunion.
    - Requirements: R2, R3, R5. Counts include sealed scenic rooms.
- [x] 3. Integrate physical phones, reciprocal evidence, voice/text, reconnect evidence and simultaneous circuit escape.
    - Requirements: R3, R4, R5. Local voice previously verified; WAN TURN remains open.
- [x] 4. Add Halloween medical dressing, distributed bounded flicker and reduced-motion behavior.
    - Requirements: R6.
- [x] 5. Provide separate deployable NestJS/PostgreSQL/TURN setup and game bridge.
    - Requirement: R8. Sibling backend build and four tests previously passed; live database/container acceptance remains open.
- [x] 6. Restore Episode Two Shift configuration to the shared controller values.
    - Requirement: R7. Source correction implemented; native input acceptance is task 9.
- [x] 7. Complete cafe/beach stall fixes and verify crowd streaming, water updates and route performance.
    - Requirement: R7. `scripts/verify-beach-life.mjs` passed all 9 groups. The live desktop-emulated 60-frame sample (561 logical people, 80 spawned/visible rigs, 15 animated) improved from 48.14 ms mean / 63.10 ms p95 to 30.94 ms / 45.70 ms after removing repeated blocker-array allocation and replacing the square-root proximity check. Draw calls stayed at 1,324. This is one headless browser run per revision, not physical-device acceptance.
- [x] 8. Run final TypeScript, lint, full tests, standard/commercial builds and two-client five-floor protocol acceptance.
    - Requirements: R1-R8. `node scripts/kiro-workflow.mjs verify` passed typecheck, repository ESLint and **162/162 tests**. Standard and commercial production builds passed. `scripts/verify-kiro-ui.mjs` passed the muted five-floor two-client walkthrough with no unexpected issues; its final sample was 568 draw calls / 16.7 ms, 1,947 render components and 166 loaded resources.
- [ ] 9. Complete muted production browser walkthrough, native Shift check and cafe/beach smoke test.
    - Requirements: R1-R7. Muted two-client five-floor walk and all 9 beach-life groups now pass. Native hardware Shift and physical-device checks remain open; synthetic CDP key input is not native-device acceptance.
- [ ] 10. Validate real PostgreSQL migration/concurrency, containers, WAN TURN and physical devices when infrastructure is available.
    - Requirements: R4, R8. Docker engine was stopped; no public deployment performed.
- [ ] 11. Finish current handoff and submission evidence with accurate remaining limits.
    - Requirement: R8. No award, puzzle-duration or Kiro execution claims without evidence.
- [ ] 12. Confirm hook event dispatch in the installed Kiro IDE.
    - Requirement: R8. Local command execution and configuration review are separate from IDE dispatch.
- [x] 13. Add online player registration and account-owned Episode 1 / Episode 2 checkpoint sync.
    - Requirements: R1, R8. Supabase Auth REST plus an RLS-protected Postgres checkpoint migration, required email registration/sign-in UI, cloud save/load/delete integration, and per-account local fallback are implemented. `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are placeholders only; no hosted project, migration, real provider request or public deployment has been configured or verified.
- [ ] 14. Configure and deploy the free demo stack, then verify remote account saves and live voice/TURN.
    - Requirements: R4, R8. Choose the provider accounts, apply the Supabase migration, configure private deployment environment values and test cold starts, account confirmation, cross-browser save ownership and relay billing before claiming online acceptance.
- [x] 15. Remove unauthenticated guest entry and require online sign-in as the single game-entry action.
    - Requirements: R1, R8. Configured accounts enter after successful sign-in/registration; when configuration is missing the form remains visible and sign-in is disabled with setup guidance. Per-account local checkpoint fallback remains available after sign-in. No separate guest or “Continue locally” action remains.
