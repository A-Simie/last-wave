import type { BoxDefinition, Vector3Tuple } from '../../data/foundation.ts';

export type WardRole = '017' | '018';
export type WardAction =
    'band' | 'file' | 'notice' | 'tags' | 'fuses' | 'recording' | 'phone' | 'gate' | 'machine' | 'exit';
export const ROLES: readonly WardRole[] = ['017', '018'];
export const wingOffset = (role: WardRole) => (role === '017' ? 0 : 66);
export const wingPoint = (role: WardRole, x: number, z: number): Vector3Tuple => [x + wingOffset(role), 1.05, z];
export const PAIR_SPAWNS: Record<WardRole, Vector3Tuple> = { '017': [5, 1.05, 5], '018': [71, 1.05, 5] };
export const PAIR_STATIONS: Record<WardAction, readonly [number, number]> = {
    band: [4.9, 3.4],
    file: [15, 3.4],
    notice: [24, 19],
    tags: [5, 18.7],
    fuses: [24, 22],
    recording: [24, 3.4],
    phone: [10.8, 11.2],
    gate: [28.2, 12],
    machine: [39, 9],
    exit: [47, 27]
};
export const stationPoint = (role: WardRole, action: WardAction): Vector3Tuple => {
    if (action === 'machine') return role === '017' ? [39, 1.05, 9] : [55, 1.05, 19];
    if (action === 'exit') return [47, 1.05, 26];
    if (action === 'gate' && role === '018') return [66.8, 1.05, 12];
    const [x, z] = PAIR_STATIONS[action];
    return wingPoint(role, x, z);
};
const box = (name: string, x: number, z: number, w: number, d: number, h = 3.5): BoxDefinition => ({
    name,
    position: [x, h / 2, z],
    size: [w, h, d]
});
const wing = (offset: number): BoxDefinition[] => [
    box(`north-${offset}`, offset + 15, 0, 30, 0.22),
    box(`south-${offset}`, offset + 15, 26, 30, 0.22),
    ...[0, 30].flatMap((x) => [
        box(`end-a-${x}-${offset}`, offset + x, 5, 0.22, 10),
        box(`end-b-${x}-${offset}`, offset + x, 20, 0.22, 12)
    ]),
    ...[10, 16].flatMap((z) =>
        (z === 16
            ? [
                  [0, 3],
                  [5, 10],
                  [10, 20],
                  [20, 23],
                  [25, 30]
              ]
            : [
                  [0, 3],
                  [5, 14],
                  [16, 23],
                  [25, 30]
              ]
        ).flatMap(([a, b], i) =>
            z === 16 && a === 10
                ? [
                      box(`mortuary-sill-${offset}`, offset + 15, z, 10, 0.22, 0.95),
                      {
                          name: `mortuary-lintel-${offset}`,
                          position: [offset + 15, 3.1, z] as Vector3Tuple,
                          size: [10, 0.8, 0.22] as Vector3Tuple
                      }
                  ]
                : [box(`corridor-${offset}-${z}-${i}`, offset + (a + b) / 2, z, b - a, 0.22)]
        )
    ),
    ...[10, 20].flatMap((x) => [
        box(`partition-n-${offset}-${x}`, offset + x, 5, 0.22, 10),
        box(`partition-s-${offset}-${x}`, offset + x, 21, 0.22, 10)
    ])
];
export const PAIR_WALLS: readonly BoxDefinition[] = [
    ...wing(0),
    ...wing(66),
    box('unused-west-end', 0, 12, 0.22, 4),
    box('unused-east-end', 96, 12, 0.22, 4),
    box('link-north-west', 33, 10, 6, 0.22),
    box('link-south-west', 33, 14, 6, 0.22),
    box('link-north-east', 63, 10, 6, 0.22),
    box('link-south-east', 63, 14, 6, 0.22),
    box('surge-north', 48, 4, 24, 0.22),
    box('surge-south-a', 40.5, 28, 9, 0.22),
    box('surge-south-b', 54, 28, 12, 0.22),
    box('surge-west-a', 36, 7, 0.22, 6),
    box('surge-west-b', 36, 21, 0.22, 14),
    box('surge-east-a', 60, 7, 0.22, 6),
    box('surge-east-b', 60, 21, 0.22, 14)
];
export const PAIR_BARRIERS: readonly BoxDefinition[] = [0, 66].map((o) =>
    box(`mortuary-window-${o}`, o + 15, 16, 10, 0.22)
);
export const PAIR_GATES: Record<WardRole, BoxDefinition> = {
    '017': box('isolation-gate-017', 30, 12, 0.22, 4),
    '018': box('isolation-gate-018', 66, 12, 0.22, 4)
};
export const PAIR_EXIT = box('paired-service-exit', 47, 28, 3, 0.22);
export const PAIR_MACHINES: readonly BoxDefinition[] = [
    box('surge-machine-017', 39, 7.3, 1.8, 0.8, 1.3),
    box('surge-machine-018', 55, 17.3, 1.8, 0.8, 1.3)
];
export const PAIR_PROPS: readonly BoxDefinition[] = ROLES.flatMap((role) => {
    const o = wingOffset(role);
    return [
        box(`bed-${role}`, o + 4, 2.1, 1.05, 2.1, 0.98),
        box(`desk-${role}`, o + 15, 2, 2.4, 1, 0.76),
        box(`security-${role}`, o + 24, 2, 2.4, 1, 0.76),
        box(`theatre-${role}`, o + 5, 21, 1.5, 2.4, 0.98),
        box(`coffin-${role}`, o + 16, 21, 1.0, 2.2, 0.65)
    ];
});
export const insidePairFloor = (x: number, z: number) =>
    (((x > 0.55 && x < 29.45) || (x > 66.55 && x < 95.45)) && z > 0.55 && z < 25.45) ||
    (x >= 29.45 && x <= 66.55 && z > 10.55 && z < 13.45) ||
    (x > 36.55 && x < 59.45 && z > 4.55 && z < 27.45);
const pairSolids = (gates: readonly WardRole[], exit: boolean) => [
    ...PAIR_WALLS,
    ...PAIR_PROPS,
    ...PAIR_BARRIERS,
    ...PAIR_MACHINES,
    ...ROLES.filter((r) => !gates.includes(r)).map((r) => PAIR_GATES[r]),
    ...(exit ? [] : [PAIR_EXIT])
];
const CLEARANCE = 0.35;
export const pairCanStand = (x: number, z: number, gates: readonly WardRole[] = [], exit = false) => {
    if (!Number.isFinite(x) || !Number.isFinite(z) || !insidePairFloor(x, z)) return false;
    return !pairSolids(gates, exit).some(
        ({ position, size }) =>
            Math.abs(x - position[0]) < size[0] / 2 + CLEARANCE && Math.abs(z - position[2]) < size[2] / 2 + CLEARANCE
    );
};
export const pairClearSegment = (
    a: readonly number[],
    b: readonly number[],
    gates: readonly WardRole[],
    exit = false
) => {
    if (!pairCanStand(a[0], a[2], gates, exit) || !pairCanStand(b[0], b[2], gates, exit)) return false;
    for (const { position, size } of pairSolids(gates, exit)) {
        let enter = 0,
            leave = 1;
        for (const axis of [0, 2]) {
            const min = position[axis] - size[axis] / 2 - CLEARANCE + 1e-7;
            const max = position[axis] + size[axis] / 2 + CLEARANCE - 1e-7;
            const delta = b[axis] - a[axis];
            if (Math.abs(delta) < 1e-9) {
                if (a[axis] <= min || a[axis] >= max) {
                    enter = 2;
                    break;
                }
            } else {
                const t0 = (min - a[axis]) / delta,
                    t1 = (max - a[axis]) / delta;
                enter = Math.max(enter, Math.min(t0, t1));
                leave = Math.min(leave, Math.max(t0, t1));
            }
        }
        if (enter <= leave) return false;
    }
    const steps = Math.max(1, Math.ceil(Math.hypot(a[0] - b[0], a[2] - b[2]) / 0.1));
    for (let i = 1; i < steps; i++)
        if (!insidePairFloor(a[0] + ((b[0] - a[0]) * i) / steps, a[2] + ((b[2] - a[2]) * i) / steps)) return false;
    return true;
};
