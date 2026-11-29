import type { BoxDefinition, Vector3Tuple } from '../../data/foundation.ts';

export type WardRole = '017' | '018';
export type WardAction =
    'band' | 'file' | 'notice' | 'tags' | 'fuses' | 'recording' | 'phone' | 'gate' | 'stairs' | 'machine' | 'exit';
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
    stairs: [20, -0.7],
    machine: [39, 9],
    exit: [47, 27]
};
export const stationPoint = (role: WardRole, action: WardAction, floor = 0): Vector3Tuple => {
    const shuffled: Partial<Record<WardAction, readonly [number, number][]>> = {
        file: [
            [15, 3.4],
            [12.5, -8.5],
            [17.5, -8.5],
            [15, 3.4],
            [27.5, -8.5]
        ],
        tags: [
            [5, 18.7],
            [2.5, -8],
            [7.5, -6.5],
            [22.5, -8],
            [17.5, -8]
        ],
        recording: [
            [24, 3.4],
            [17.5, -7],
            [22.5, -7],
            [12.5, -7],
            [24, 3.4]
        ]
    };
    const anchor = shuffled[action]?.[floor];
    if (anchor) return wingPoint(role, anchor[0], anchor[1]);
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
    ...[
        [0, 7],
        [9, 21],
        [23, 30]
    ].map(([a, b], i) => box(`north-access-${offset}-${i}`, offset + (a + b) / 2, 0, b - a, 0.22)),
    box(`annex-north-${offset}`, offset + 15, -14, 30, 0.22),
    box(`annex-west-${offset}`, offset, -7, 0.22, 14),
    box(`annex-east-${offset}`, offset + 30, -7, 0.22, 14),
    ...Array.from({ length: 6 }, (_, i) => [i * 5, i * 5 + 1.6, i * 5 + 3.4, i * 5 + 5]).flatMap(([a, b, c, d], i) => [
        box(`annex-door-wall-${offset}-${i}-a`, offset + (a + b) / 2, -4, b - a, 0.22),
        box(`annex-door-wall-${offset}-${i}-b`, offset + (c + d) / 2, -4, d - c, 0.22)
    ]),
    ...[5, 10, 15, 20, 25].map((x) => box(`annex-partition-${offset}-${x}`, offset + x, -9, 0.22, 10)),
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
        box(`coffin-${role}`, o + 16, 21, 1.0, 2.2, 0.65),
        box(`stairwell-${role}`, o + 20, -2.4, 1.3, 1.9, 1.4),
        box(`annex-bed-${role}`, o + 3, -11, 1.1, 2.2, 0.98),
        box(`annex-cot-${role}`, o + 7.5, -8.5, 1.1, 2.1, 0.7),
        box(`annex-chair-${role}`, o + 12, -12.5, 0.85, 0.72, 0.8),
        box(`annex-side-table-${role}`, o + 12, -10.5, 1, 0.45, 0.7),
        box(`annex-trolley-${role}`, o + 7.8, -11, 0.9, 0.8, 1),
        box(`annex-archive-${role}`, o + 18.2, -12.5, 1.7, 0.8, 1.85),
        box(`annex-table-${role}`, o + 14, -10, 2.4, 1, 0.76),
        box(`annex-coffin-${role}`, o + 26.8, -11, 1.1, 2.3, 0.85)
    ];
});
export const PAIR_EXPLORATION = [
    {
        id: 'quarantine',
        label: 'QUARANTINE',
        x: 2.5,
        z: -7,
        text: 'The beds were never discharged. Every tag says HOLD FOR PAIRED OBSERVATION.'
    },
    {
        id: 'observation',
        label: 'OBSERVATION',
        x: 7.5,
        z: -6.5,
        text: 'A chart records two people responding to the same signal from separate rooms.'
    },
    {
        id: 'archive',
        label: 'ARCHIVE',
        x: 12.5,
        z: -7,
        text: 'The transfer order has two arrivals and no names. A shared memory does not prove you knew each other.'
    },
    {
        id: 'laboratory',
        label: 'LABORATORY',
        x: 17.5,
        z: -7,
        text: 'The experiment is labelled PAIR CIRCUIT. Each subject carries the other subject?s missing information.'
    },
    {
        id: 'chapel',
        label: 'MEMORIAL CHAPEL',
        x: 22.5,
        z: -7,
        text: 'Someone has kept a candle beside a scratched-out register. The last entry reads: answer the living voice.'
    },
    {
        id: 'ossuary',
        label: 'MEMORIAL STORE',
        x: 27.5,
        z: -7,
        text: 'Skulls and sealed coffins line the wall. A handwritten note says: the phone is your way out.'
    }
] as const;
export const PAIR_ROOMS = [
    { id: 'recovery', label: 'RECOVERY', x: 5, z: 5 },
    { id: 'records', label: 'RECORDS', x: 15, z: 5 },
    { id: 'security', label: 'SECURITY', x: 24, z: 5 },
    { id: 'procedure', label: 'PROCEDURE', x: 5, z: 22 },
    { id: 'mortuary', label: 'MORTUARY - SEALED', x: 15, z: 22 },
    { id: 'maintenance', label: 'MAINTENANCE', x: 24, z: 22 },
    ...PAIR_EXPLORATION
] as const;
export const insidePairFloor = (x: number, z: number) =>
    (((x > 0.55 && x < 29.45) || (x > 66.55 && x < 95.45)) && z > -13.45 && z < 25.45) ||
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
const pointBoxDistance = (x: number, z: number, position: readonly number[], size: readonly number[]) => {
    const dx = Math.max(0, Math.abs(x - position[0]) - size[0] / 2);
    const dz = Math.max(0, Math.abs(z - position[2]) - size[2] / 2);
    return dx * dx + dz * dz;
};
const intersectsBox = (
    a: readonly number[],
    b: readonly number[],
    position: readonly number[],
    size: readonly number[],
    padding: number
) => {
    let enter = 0,
        leave = 1;
    for (const axis of [0, 2]) {
        const min = position[axis] - size[axis] / 2 - padding + 1e-7;
        const max = position[axis] + size[axis] / 2 + padding - 1e-7;
        const delta = b[axis] - a[axis];
        if (Math.abs(delta) < 1e-9) {
            if (a[axis] <= min || a[axis] >= max) return false;
        } else {
            const t0 = (min - a[axis]) / delta,
                t1 = (max - a[axis]) / delta;
            enter = Math.max(enter, Math.min(t0, t1));
            leave = Math.min(leave, Math.max(t0, t1));
        }
    }
    return enter <= leave;
};
const cornerSegmentDistance = (x: number, z: number, a: readonly number[], b: readonly number[]) => {
    const dx = b[0] - a[0],
        dz = b[2] - a[2];
    const length = dx * dx + dz * dz;
    const t = length ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / length)) : 0;
    return (x - a[0] - t * dx) ** 2 + (z - a[2] - t * dz) ** 2;
};
export const pairCanStand = (x: number, z: number, gates: readonly WardRole[] = [], exit = false) => {
    if (!Number.isFinite(x) || !Number.isFinite(z) || !insidePairFloor(x, z)) return false;
    return !pairSolids(gates, exit).some(
        ({ position, size }) => pointBoxDistance(x, z, position, size) < CLEARANCE * CLEARANCE - 1e-10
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
        if (!intersectsBox(a, b, position, size, CLEARANCE)) continue;
        if (intersectsBox(a, b, position, size, 0)) return false;
        let distance = Math.min(
            pointBoxDistance(a[0], a[2], position, size),
            pointBoxDistance(b[0], b[2], position, size)
        );
        for (const sx of [-1, 1])
            for (const sz of [-1, 1])
                distance = Math.min(
                    distance,
                    cornerSegmentDistance(position[0] + (sx * size[0]) / 2, position[2] + (sz * size[2]) / 2, a, b)
                );
        if (distance < CLEARANCE * CLEARANCE - 1e-10) return false;
    }
    const steps = Math.max(1, Math.ceil(Math.hypot(a[0] - b[0], a[2] - b[2]) / 0.1));
    for (let i = 1; i < steps; i++)
        if (!insidePairFloor(a[0] + ((b[0] - a[0]) * i) / steps, a[2] + ((b[2] - a[2]) * i) / steps)) return false;
    return true;
};
