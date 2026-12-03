# Design Document

## Overview

This feature covers visual dressing and additional traffic within the existing ward and street layouts.

## Hospital pumpkins

Placement data moved out of the draw loop into `src/episodes/episode-02/hospitalDressing.ts`, a module with no engine imports, following the convention already used by `pairLayout.ts`, `hospitalLayout.ts` and `beachLayout.ts`. That separation is what makes the data testable: `tests/hospital-dressing.test.mjs` imports it directly under Node's type stripping, which cannot load `HospitalHorror.ts` because that file reaches into PlayCanvas.

- `HOSPITAL_PUMPKIN_SPOTS` holds wing-local `[x, z]` pairs. `createHospitalHorror` is called once per wing with the wing offset (0 and 66) and once per floor, so one spot yields one pumpkin per wing per floor.
- `compactPumpkinSpots()` returns every other spot, so reduced-detail runs thin the same layout instead of defining a second one.
- Each pumpkin is built from existing primitives: an ellipsoid body, a stem box, two eye plates and a grin plate, with materials already owned by the scene. No new material, texture or asset.

The test asserts three things against the shared geometry: every solid box is axis aligned (so a footprint comparison is valid), every spot is inside `insidePairFloor` for both wings, and no spot's 0.26 m half-footprint overlaps `PAIR_WALLS`, `PAIR_PROPS`, `PAIR_BARRIERS`, `PAIR_MACHINES`, either gate or `PAIR_EXIT`. The first run of that test rejected a candidate spot that clipped `annex-partition-0-5`, which is why placement is now a check rather than a judgement.

## Street buildings

`STREET_BUILDING_MODELS` in `src/episodes/episode-01/streetLayout.ts` maps a block name from `src/data/foundation.ts` to a prepared model. `CafeSurroundings.ts` looks up that map per block and fits the model inside the existing footprint, so the collision box, and therefore checkpoint validation, is untouched. The pass fills six blocks that previously showed a procedural facade: `market-street-building-3`, `-4`, `-6`, `-8`, `west-seafront-shop-0` and `-2`, reusing models already shipped for other blocks.

## Walkers and traffic

`StreetLife.ts` composes `PEDESTRIANS` from `ORIGINAL_PEDESTRIANS` and `EXTRA_PEDESTRIANS`, where the extras are generated from x-position lists per district and then given a model and umbrella by index. Two more lists extend that pattern: four seafront walkers and two east-district walkers. Each entry joins the same sidewalk loop, animation-range gating and umbrella carry path as its neighbours.

`TRAFFIC` gains two vehicles on existing lanes, chosen so neither shares a lane position with another entry: a `porsche` westbound at 15.2 and a `policeCar` eastbound at 11.2. Both models are already in the street set and neither is in the non-commercial substitution list, so the commercial build is unaffected.

## Counts after this pass

| Content | Before | After |
| --- | --- | --- |
| Hospital pumpkin spots per wing per floor | 16 (8 reduced) | 22 (11 reduced) |
| Supplied building placements on the street | 24 | 30 |
| Sidewalk walkers | 45 | 51 |
| Moving vehicles | 14 | 16 |

## Testing Strategy

Use geometry checks for dressing, road and crowd verification for movement, and separate standard and commercial builds. Review device density with the existing acceptance tasks.
