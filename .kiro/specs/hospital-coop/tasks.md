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
- [ ] 7. Complete cafe/beach stall fixes and verify crowd streaming, water updates and route performance.
    - Requirement: R7. Bounded rigs, mesh updates and A* are under final review.
- [ ] 8. Run final TypeScript, lint, full tests, standard/commercial builds and two-client five-floor protocol acceptance.
    - Requirements: R1-R8. Previous five-floor full suite: 151 tests; latest movement/history focus: 14 tests. Rerun after current changes.
- [ ] 9. Complete muted production browser walkthrough, native Shift check and cafe/beach smoke test.
    - Requirements: R1-R7. Latest full graphical run stopped at SDK partner band timeout; not accepted.
- [ ] 10. Validate real PostgreSQL migration/concurrency, containers, WAN TURN and physical devices when infrastructure is available.
    - Requirements: R4, R8. Docker engine was stopped; no public deployment performed.
- [ ] 11. Finish current handoff and submission evidence with accurate remaining limits.
    - Requirement: R8. No award, puzzle-duration or Kiro execution claims without evidence.
- [ ] 12. Confirm hook event dispatch in the installed Kiro IDE.
    - Requirement: R8. Local command execution and configuration review are separate from IDE dispatch.
