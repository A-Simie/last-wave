# Halloween Dressing and Street Ambience Tasks

Density pass over existing scenes, 2026-12-02. No new scene, mechanic or asset.

- [x] 1. Extract hospital pumpkin placement into testable data and add six spots per wing.
    - Requirements: R1, R2. `src/episodes/episode-02/hospitalDressing.ts` holds 22 wing-local spots, up from 16; `compactPumpkinSpots()` keeps 11 for reduced-detail runs; `HospitalHorror.ts` consumes both.
- [x] 2. Assert every pumpkin placement against the shared ward geometry.
    - Requirements: R1, R2, R6. `tests/hospital-dressing.test.mjs` checks axis alignment of all solids, containment in `insidePairFloor` for both wings, no overlap with walls, props, barriers, machines, gates or the exit, and that the reduced set is every other spot. The run rejected one candidate spot that clipped `annex-partition-0-5`; it was moved to a scanned clear position at `[2.4, -6.5]`.
- [x] 3. Fill six more street blocks with supplied building models.
    - Requirements: R1, R3. `market-street-building-3`, `-4`, `-6`, `-8`, `west-seafront-shop-0` and `-2` in `streetLayout.ts`, reusing shipped models; collision boxes unchanged, so no checkpoint position is displaced.
- [x] 4. Add six sidewalk walkers and two vehicles on existing loops and lanes.
    - Requirements: R3, R4. `StreetLife.ts` extends `EXTRA_PEDESTRIANS` by four seafront and two east-district entries, and `TRAFFIC` by a `porsche` at lane 15.2 start 10 and a `policeCar` at lane 11.2 start -70; neither start collides with an existing lane position, and neither model is in the non-commercial set.
- [x] 5. Verify the pass.
    - Requirements: R4, R6. On Node v22.23.4: `node scripts/kiro-workflow.mjs verify` exit 0 with typecheck, repository ESLint and **169/169 tests** (162 before this pass plus 4 new); `vite build` exit 0; `VITE_ASSET_POLICY=commercial vite build` exit 0. Temporary output folders were deleted.
- [ ] 6. Confirm visual density and frame cost on a physical device.
    - Requirements: R4, R6. Static analysis and headless checks do not cover perceived density or thermals on a phone. Pair this with `../hospital-coop/tasks.md` task 9 and `../entry-and-episode-01/tasks.md` task 6 rather than claiming it separately.
- [ ] 7. Re-run the muted browser suites to capture the new counts in a screenshot pass.
    - Requirements: R6. `scripts/verify-kiro-ui.mjs` and `scripts/verify-beach-life.mjs` were not re-run in this pass; only tests and builds were.
