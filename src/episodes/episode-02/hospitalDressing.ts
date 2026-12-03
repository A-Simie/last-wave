/**
 * Placement data for Episode Two Halloween dressing. Kept free of engine imports so the domain tests can load it
 * directly, like `pairLayout.ts` and `hospitalLayout.ts`. Both pumpkin systems below are placed per wing and per
 * floor, so a spot in either list yields ten pumpkins across the five-floor hospital.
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

/**
 * The second, denser pumpkin system: lantern rows lining the corridor walls and the annex, owned by
 * `HospitalHalloween.ts`. Every fourth lantern is the larger 0.62 m body, the rest are 0.44 m.
 */
export const HOSPITAL_LANTERN_SPOTS: readonly (readonly [number, number])[] = [
    [1.25, 8.8],
    [2.7, 9.4],
    [1.25, 10.4],
    [2.7, 11.1],
    [1.35, 1.4],
    [3.0, 1.7],
    [7.8, 1.5],
    [9.2, 1.6],
    [20.8, 1.5],
    [22.2, 1.6],
    [27.0, 1.4],
    [28.5, 1.7],
    [1.3, 24.2],
    [3.0, 24.1],
    [7.8, 24.2],
    [9.2, 24.1],
    [20.8, 24.2],
    [22.2, 24.1],
    [27.0, 24.2],
    [28.5, 24.1],
    [8.1, -12.2],
    [9.6, -12.2],
    // 12.9 and 17.1 rather than 12.4 and 17.6: those positions put the lantern inside the annex chair and the
    // archive unit. `tests/hospital-dressing.test.mjs` fails if either is restored.
    [12.9, -12.2],
    [13.9, -12.2],
    [16.1, -12.2],
    [17.1, -12.2],
    [20.4, -12.2],
    [21.9, -12.2]
];

/** Reduced-detail runs keep the first twelve lanterns, which are the corridor approach and the first ward row. */
export const COMPACT_LANTERN_COUNT = 12;

/** Body width of lantern `index`, matching the size cycle in `HospitalHalloween.ts`. */
export const lanternSize = (index: number): number => (index % 4 === 0 ? 0.62 : 0.44);
