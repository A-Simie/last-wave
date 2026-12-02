/**
 * Placement data for Episode Two Halloween dressing. Kept free of engine imports so the domain tests can load it
 * directly, like `pairLayout.ts` and `hospitalLayout.ts`.
 */

/**
 * Carved pumpkins in wing-local coordinates, used once per wing and floor. Decor carries no collider, so every spot
 * must stay inside the walkable floor and clear of solid geometry; `tests/hospital-dressing.test.mjs` asserts both
 * against the shared `pairLayout` boxes.
 */
export const HOSPITAL_PUMPKIN_SPOTS: readonly (readonly [number, number])[] = [
    [24, 18],
    [16, 24],
    [1.1, 12.2],
    [1.3, -12.5],
    [8.8, -12.5],
    [11.2, -5],
    [18.5, -5.5],
    [21.2, -12.4],
    [28.5, -12.3],
    [28.5, -5.3],
    [1.3, 8],
    [18.8, 8.5],
    [28.5, 8],
    [1.2, 24.5],
    [8.4, 24.5],
    [21.3, 24.4],
    [4.6, 12.3],
    [14.4, 12.3],
    [24.3, 12.3],
    [11.3, 18.4],
    [2.4, -6.5],
    [24.4, -8.6]
];

/** Mobile keeps every other spot, so the lantern line still reads at a lower prop count. */
export const compactPumpkinSpots = (): readonly (readonly [number, number])[] =>
    HOSPITAL_PUMPKIN_SPOTS.filter((_, i) => i % 2 === 0);
