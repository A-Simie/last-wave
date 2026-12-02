# Halloween Dressing and Street Ambience Requirements

Scope: the density pass over existing scenes — more carved pumpkins in the hospital wards, more supplied buildings on Seafront Avenue, and more walkers and traffic. No new scene, mechanic or asset is in scope, and no existing behavior may change.

## R1 - Decoration never becomes an obstacle

Added dressing shall be visual only. No added prop shall carry a collider, alter a collision box, or sit inside walkable geometry in a way that clips solid props. Hospital pumpkin placements shall be data, not literals buried in a draw call, and shall be asserted against the shared `pairLayout` geometry rather than placed by eye.

Because checkpoint validation re-checks saved positions against current geometry, this pass shall add no new solid: existing street blocks may exchange a procedural facade for a supplied building model, since the block's collision box is unchanged, but no new planter, kiosk or building footprint shall appear.

## R2 - Hospital wards read as Halloween on every floor

Each ward floor shall carry carved pumpkins in both wings, placed inside the walkable floor and clear of walls, props, barriers, machines, gates and the service exit. Mobile and other reduced-detail runs shall keep a smaller subset of the same spots rather than a different layout, so the two presentations cannot drift apart.

## R3 - Seafront Avenue looks inhabited

More of the existing street blocks shall use supplied building models, spread across the market street and the west seafront rather than clustered. The sidewalk population and moving traffic shall increase on existing loops and lanes only, with vehicle start positions spaced so no two vehicles share a lane position.

## R4 - Performance and policy behavior are preserved

Added characters and vehicles shall reuse the existing streaming, animation-range and static-batching paths, so the per-frame cost scales with visible props rather than with the population. Both asset policies shall continue to build: the pass shall use no non-commercial model, so the commercial substitution set is unchanged.

## R5 - Counts stay documented where they are claimed

Documented prop and population counts shall match the data after this pass, in `AGENTS.md` and in the task tracker. A count stated in prose shall be traceable to the table that produces it.

## R6 - Evidence

This pass shall be accepted on typecheck, repository ESLint, the full test suite including the new placement test, and both production builds. Visual density on a physical device is not covered by those checks and shall remain stated as open.
