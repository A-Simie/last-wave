# Implementation Plan

## Overview

Tracks the login reveal and Episode One story route up to the Episode Two handoff (`specs/hospital-coop/tasks.md`).

## Tasks

- [x] 1. Build 44-second forest bridge, dungeon pit, goblin sentries and homography-projected Supabase login board.
    - _Requirements: 1, 2_
- [x] 2. Implement Tideline café opening, voiced VOA bulletin, friend dialogue, bag pickup, Signal Check quest and control lessons.
    - _Requirements: 3, 6_
- [x] 3. Build 320×240 m Seafront Avenue, walkable restaurant interiors, pedestrians, Porsche traffic and beach plaza admission.
    - _Requirements: 4, 6_
- [x] 4. Implement 240×48 m living beach, procedural water/rides, three free-order discoveries and streamed crowd optimization.
    - _Requirements: 5, 6_
    - `scripts/verify-beach-life.mjs` passed 9/9 groups (30.94 ms mean / 45.70 ms p95 in headless Chrome; physical-device profiling remains open).
- [x] 5. Implement automatic tsunami warning, playable dune evacuation, friend separation, blinking blackout and version-5 checkpoint migration.
    - _Requirements: 5, 6_
- [ ] 6. Validate performance on representative devices and repeat checkpoint sync on the target hosted build.
    - _Requirements: 2, 5_
    - [Shared validation checklist](../../../docs/TASKS.md#next-validation)
- [x] 7. Restore keyboard gameplay after a dialog or instruction closes.
    - _Requirements: 6_
    - Muted Chrome verified that the Controls dialog blocked movement and that its Close button and Escape both restored WASD without pointer lock or a canvas click.
- [x] 8. Explain Shift-to-run alongside WASD in the movement lesson, courtyard Guide, Controls panel, and evacuation HUD.
    - _Requirements: 3_
    - Confirmed all four prompts in the commercial build and documented the shared shortcut in the [player controls guide](../../../docs/GAME_DESIGN.md#controls-and-recovery). See the [verification record](../../../docs/TASKS.md#hosted-ward-recovery-autosave-and-keyboard-controls-2026-12-03).
