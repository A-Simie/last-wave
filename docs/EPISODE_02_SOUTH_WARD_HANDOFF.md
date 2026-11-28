# Episode Two South Ward prototype handoff

**Date:** 2026-11-28<br />
**Scope:** Episode One after-blackout handoff through the redesigned South Ward service exit.<br />
**Status:** Playable decayed-ward interior with live floor-map navigation. It is not the South Ward plus Lantern Hub feasibility slice.

## Delivered route

1. A completed Episode One blackout offers **Continue to Episode 2**.
2. `Game.ts` shows a black **Waking up** handoff and lazy-loads the hospital asset group.
3. Asset failure keeps the Episode One ending and offers retry/back. All model and texture requests settle before cleanup; retry starts only after every successful sibling resource has an owner and has been released.
4. `HospitalScene.ts` is committed through `SceneManager` only after validation and construction succeed.
5. The player explores the 30 × 13 m ward in any order:
    - Clue 01, numbered wristband.
    - Clue 02, restricted patient file.
    - Facilities notice and breaker panel.
    - Clue 03, earlier transfer recording, plus service keycard and damaged recorder.
6. Security and service-door circuits must be restored. Ward lights overload harmlessly and do not alter saved state.
7. The service exit stays closed until the other four investigation objectives are complete. The powered, keyed door then opens and the end card stops the slice; an invisible threshold collider prevents walking into the unbuilt exterior.

There is no hospital chase, later clue, multiplayer, backend or second zone.

## Visual and navigation redesign

South Ward follows the user-supplied abandoned-hospital composition without changing the story route. Patient 017 wakes between high barred windows and a raised clinical bed, with an active monitor, IV stand, bedside locker and partly drawn curtain. Dark green lower walls, peeling/damp patches, dirty floor areas, exposed ceiling rails and rusted services carry through the corridor. The former waiting bay reads as an abandoned procedure station with a table, twin surgical lamp, anaesthesia machine, instrument trolley and service column. Desktop uses two shadowed window beams and SSAO; compact devices retain the lighting direction with fewer shadows and dressing pieces.

The old narrative card is replaced only in South Ward by a 30 × 13 live floor map. Floor-height wall segments come from the same layout as collision; lintels are omitted so doorways remain visibly open. The player marker, canonical next-objective marker, route line, room labels and rounded distance update from live world coordinates. The original text navigation remains available to assistive technology. Episode One does not receive the map.

## Ownership

- `src/core/HospitalAssets.ts`: lazy 23-container/eight-texture load, settle-before-cleanup retry handling and application-lifetime release.
- `src/data/hospitalModels.ts`: prepared file names, decoded bounds, real-world fit and surface sets.
- `src/episodes/episode-02/hospital.ts`: Clues 01–03, inventory definitions, interaction IDs and **Patient Unknown** quest data.
- `src/episodes/episode-02/hospitalLayout.ts`: shell, doorways, prop placements, shared solids, spawn, prototype threshold, canonical objective stations, floor-cut map definition and checkpoint-valid geometry.
- `src/episodes/episode-02/hospitalPower.ts`: canonical security/service-door circuits and harmless overload result.
- `src/episodes/episode-02/HospitalWard.ts`: decayed shell/dressing, clinical and procedure props, high windows/daylight, live patient/security screens, interactions, breaker feedback, final-objective exit gate and service-door animation.
- `src/episodes/episode-02/ClueViewer.ts` and `src/ui/CluePanel.ts`: readable clue state and modal presentation.
- `src/episodes/episode-02/HospitalState.ts`: separate Episode Two version-1 checkpoint.
- `src/scenes/HospitalScene.ts`: player/camera/system composition, live map payload and South Ward runtime adapter.
- `src/scenes/FoundationScene.ts`: shared navigation label/distance plus optional map definition/player/target contract.
- `src/ui/GameHud.ts` and `src/ui/game.css`: hospital-only SVG floor map, accessible text status and responsive/reduced-motion presentation.
- `src/scenes/interiorLighting.ts`: reference-counted ambient/fog ownership across hospital replacement.
- `src/ui/SliceEndPanel.ts`: explicit prototype boundary and save/stay/restart actions.
- `src/core/Game.ts`: transition, scene replacement, modal exclusivity, separate save routing and teardown.

`HospitalScene` currently returns the shared `FoundationScene` interface and creates a no-op Episode One `StreetEntryProgress` adapter to satisfy it. If Lantern Hub is later approved, define a small episode-neutral scene surface before widening that workaround.

## Persistence contract

Episode One remains unchanged:

- Key: `last-wave.checkpoint`
- Version: 5
- Areas: `tideline` or `beach-arrival`
- Episode Two entry boundary: `wave: 'after-blackout'`

South Ward uses:

- Key: `last-wave.episode2.checkpoint`
- Version: 1
- Scene/area: `hospital` / `south-ward`
- Fields: safe player position, hospital quest snapshot, hospital inventory snapshot and canonical powered-breaker list

Validation ties each completed clue objective to its evidence, requires security power before the recording, requires both circuits for the power objective and requires all prior evidence plus the keycard for exit completion. Invalid writes do not replace the last valid Episode Two checkpoint. Episode Two save/load/delete never touches the Episode One key.

A valid existing Episode Two checkpoint resumes when the player continues from the blackout. Otherwise `createHospitalEntrySnapshot` creates a fresh South Ward state and rejects any Episode One boundary other than after-blackout.

## Assets and licensing

`public/assets/hospital/` contains 23 GLBs and eight JPEG maps, totaling 2,248,865 bytes. All files ship in full and commercial policies.

- Eleven Kenney Furniture Kit 2.0 props, CC0, retained as reusable ward/office dressing.
- Ten texture-free **Hospital Wards and Clinic Operations** clinical props by 3D Assets, CC0: two ward beds, patient monitor, IV stand, curtain, surgical lamp, operating table, anaesthesia machine, instrument trolley and theatre service column. The source catalogue reports AI assistance by Claude Fable 5.1.
- Quaternius First Aid Kit, CC0, placed on the ward desk.
- Poly by Google Wheelchair, CC BY 3.0, byte-preserved; placement and scale are runtime-only.
- Poly Haven `interior_tiles`, `concrete_wall_003` and `white_stucco` maps, CC0, re-encoded to 1024 × 1024 JPEG without pixel edits.

The proposed tris.blend Sketchfab bed is not deployed because the official download requires authentication and no file was supplied. The proposed heyheythere free-sampler URL returned 404 while the parent currently exposes the paid full pack; it is not deployed. Individual CC0 components from the supplied operating-theatre family provide the replacement medical set.

`scripts/hospital.prepared.json` records sizes, hashes, bounds, authors, licences, sources and texture download records. `scripts/prepare-hospital-assets.mjs` reproduces outputs from the ignored local source library and external offline glTF/Sharp tools. Keep prepared runtime files, manifest, script, `docs/ASSET_LICENSES.md` and `public/assets/credits.html` versioned.

## Verification

Use supported Node 22.23.4:

```powershell
$nodeRoot = 'C:\Users\HP\AppData\Local\Temp\opencode\node-v22.23.4-win-x64'
$env:Path = "$nodeRoot;$env:Path"
pnpm lint
pnpm typecheck
pnpm test
Remove-Item Env:VITE_ASSET_POLICY -ErrorAction SilentlyContinue
pnpm build
$env:VITE_ASSET_POLICY = 'commercial'
pnpm build
Remove-Item Env:VITE_ASSET_POLICY -ErrorAction SilentlyContinue
```

Final repository results:

- ESLint passed.
- TypeScript passed.
- 134/134 tests passed.
- Full and commercial production builds passed when run sequentially.
- All 31 prepared hospital output hashes matched the manifest.
- Diff whitespace passed.

The browser smoke runner is intentionally local-only at `verification.local/verify-hospital-smoke.mjs`; it is not a checked-in acceptance test. It uses production preview, muted isolated Chrome and CDP port 9223. The final report at `verification.local/hospital/report.json` records 12/12 passing groups and zero unexpected issues. It deliberately blocks `wardBedRaised.glb`, verifies retry/back, then blocks `floor_diff.jpg` and verifies texture-failure cleanup while preserving the ending. After unblocking both, it verifies a successful clean retry. It also covers the map remaining absent in Episode One; hospital wall/room construction; live player movement; objective-marker advancement; rounded distance; desktop, portrait, short-landscape and reduced-motion map fit; clue modal pause/focus; incomplete-evidence exit gating; the supported prototype threshold; partial/completed Episode Two save/load; Episode One raw-slot preservation; breaker behavior; neutral casebook contents; J suppression on the end card; exit completion and teardown. The runner closes Chrome in `finally`; the preview was stopped after the run.

The headless frame sample in the local report measured 20.94 ms mean / 25.80 ms p95 with 34 draw calls and 243 render components. It is diagnostic only, not a representative device result, and must not be used to pass the feasibility gate.

## Known limits and story decisions

The current prototype does not fully enact the story draft:

- The player appears standing. There is no sit-up/removal-of-attachments awakening beat.
- Episode One belongings are narratively remembered but are not represented in the fresh hospital inventory.
- The bedside flashlight is absent.
- The security clue is readable and the world monitor animates, but the modal has no pause/replay/transcript controls.
- The service exit ends at a card rather than hospital grounds and an exterior daylight reveal.
- No South Ward exterior, Lantern Hub, Clue 04 or city route exists.
- No named representative phone/laptop budget or physical-device frame-time, memory or load-time evidence exists.
- Safari/Firefox, hardware audio and gamepad behavior remain unverified for this slice.

Do not silently expand these substitutions. Review them against `EPISODE_02_STORY_DRAFT.md` before changing the prototype.

## Next action

1. Review the standing start, inventory continuity, flashlight and clue-playback substitutions with the user.
2. Complete the unchecked writing pass: complementary 017/018 perspectives, private mystery timeline, clue derivations and measured route assumptions.
3. If later implementation is approved, define representative devices and numeric budgets before building Lantern Hub.
4. Build and measure Lantern Hub as the second half of the feasibility slice. Do not start later zones, multiplayer or backend work before the gate is evaluated.
