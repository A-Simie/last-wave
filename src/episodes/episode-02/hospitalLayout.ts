import type { BoxDefinition, Vector3Tuple } from '../../data/foundation.ts';
import { CHARACTER_COLLISION } from '../../data/foundation.ts';
import { HOSPITAL_MODELS } from '../../data/hospitalModels.ts';
import type { HospitalModelId } from '../../data/hospitalModels.ts';

/**
 * South Ward floor plan, in metres. x runs east, z runs south, floor is y = 0.
 *
 *   z=0   +----------+----------+----------+----------+   north rooms: patient room, ward office,
 *         | patient  | ward     | security | supply   |   security station, supply store (closed)
 *   z=5   +--  ----------  ----------  ----------------+
 *         |  corridor (3 m wide)                     [E]|   [E] = service exit (x = 30)
 *   z=8   +-------   -----  ------------------------+--+
 *         | waiting  | maint.   | store (closed)      |   south rooms
 *   z=13  +----------+----------+---------------------+
 *
 * The same data renders the rooms and validates saved positions, so walls cannot drift from checkpoints.
 */
export const HOSPITAL_CEILING = 3.2;
export const WALL_THICKNESS = 0.2;
export const HOSPITAL_SPAWN: Vector3Tuple = [4.6, 1.05, 3.2];
export const HOSPITAL_GROUND: BoxDefinition = {
    name: 'hospital-ground',
    position: [15, -0.1, 6.5],
    size: [32, 0.2, 14]
};
export const HOSPITAL_BOUNDS = { x: [0.1, 29.9], z: [0.1, 12.9] } as const;

// The character collision box is 2.4 m tall, so doorways need clearance above that.
const DOOR_HEIGHT = 2.6;

type Gap = readonly [number, number];

/** Wall along x (constant z). Gaps get lintels so doorways stay solid above head height. */
const wallAlongX = (name: string, z: number, x0: number, x1: number, gaps: readonly Gap[] = []): BoxDefinition[] =>
    segments(x0, x1, gaps).flatMap(([a, b, gap], index): BoxDefinition[] =>
        gap
            ? [
                  {
                      name: `${name}-lintel-${index}`,
                      position: [(a + b) / 2, (DOOR_HEIGHT + HOSPITAL_CEILING) / 2, z],
                      size: [b - a, HOSPITAL_CEILING - DOOR_HEIGHT, WALL_THICKNESS]
                  }
              ]
            : [
                  {
                      name: `${name}-${index}`,
                      position: [(a + b) / 2, HOSPITAL_CEILING / 2, z],
                      size: [b - a, HOSPITAL_CEILING, WALL_THICKNESS]
                  }
              ]
    );

/** Wall along z (constant x). */
const wallAlongZ = (name: string, x: number, z0: number, z1: number, gaps: readonly Gap[] = []): BoxDefinition[] =>
    segments(z0, z1, gaps).flatMap(([a, b, gap], index): BoxDefinition[] =>
        gap
            ? [
                  {
                      name: `${name}-lintel-${index}`,
                      position: [x, (DOOR_HEIGHT + HOSPITAL_CEILING) / 2, (a + b) / 2],
                      size: [WALL_THICKNESS, HOSPITAL_CEILING - DOOR_HEIGHT, b - a]
                  }
              ]
            : [
                  {
                      name: `${name}-${index}`,
                      position: [x, HOSPITAL_CEILING / 2, (a + b) / 2],
                      size: [WALL_THICKNESS, HOSPITAL_CEILING, b - a]
                  }
              ]
    );

function segments(start: number, end: number, gaps: readonly Gap[]): [number, number, boolean][] {
    const result: [number, number, boolean][] = [];
    let cursor = start;
    for (const [a, b] of [...gaps].sort((p, q) => p[0] - q[0])) {
        if (a > cursor) result.push([cursor, a, false]);
        result.push([a, b, true]);
        cursor = b;
    }
    if (cursor < end) result.push([cursor, end, false]);
    return result;
}

export const SERVICE_EXIT_GAP: Gap = [5.9, 7.1];
export const PATIENT_DOOR: Gap = [3.4, 4.6];
export const OFFICE_DOOR: Gap = [11.4, 12.6];
export const SECURITY_DOOR: Gap = [19.4, 20.6];
export const MAINTENANCE_DOOR: Gap = [11.4, 12.6];
export const WAITING_ARCH: Gap = [1, 7];

/** Doorways for frames and signage: `axis` is the wall direction and `line` its constant coordinate. */
export const DOORWAYS: readonly { name: string; axis: 'x' | 'z'; line: number; gap: Gap }[] = [
    { name: 'patient-room', axis: 'x', line: 5, gap: PATIENT_DOOR },
    { name: 'ward-office', axis: 'x', line: 5, gap: OFFICE_DOOR },
    { name: 'security-station', axis: 'x', line: 5, gap: SECURITY_DOOR },
    { name: 'waiting-bay', axis: 'x', line: 8, gap: WAITING_ARCH },
    { name: 'maintenance-room', axis: 'x', line: 8, gap: MAINTENANCE_DOOR },
    { name: 'service-exit', axis: 'z', line: 30, gap: SERVICE_EXIT_GAP }
];
export const DOOR_CLEARANCE = DOOR_HEIGHT;

export const HOSPITAL_WALLS: readonly BoxDefinition[] = [
    ...wallAlongX('wall-north', 0, -0.1, 30.1),
    ...wallAlongX('wall-south', 13, -0.1, 30.1),
    ...wallAlongZ('wall-west', 0, 0, 13),
    ...wallAlongZ('wall-east', 30, 0, 13, [SERVICE_EXIT_GAP]),
    ...wallAlongX('corridor-north', 5, 0, 30, [PATIENT_DOOR, OFFICE_DOOR, SECURITY_DOOR]),
    ...wallAlongX('corridor-south', 8, 0, 30, [WAITING_ARCH, MAINTENANCE_DOOR]),
    ...wallAlongZ('divider-north-1', 8, 0, 5),
    ...wallAlongZ('divider-north-2', 16, 0, 5),
    ...wallAlongZ('divider-north-3', 24, 0, 5),
    ...wallAlongZ('divider-south-1', 8, 8, 13),
    ...wallAlongZ('divider-south-2', 16, 8, 13)
];

export const HOSPITAL_CEILING_SLAB: BoxDefinition = {
    name: 'hospital-ceiling',
    position: [15, HOSPITAL_CEILING + 0.1, 6.5],
    size: [31, 0.2, 14]
};

export const SERVICE_DOOR: BoxDefinition = {
    name: 'service-door',
    position: [29.92, DOOR_HEIGHT / 2, 6.5],
    size: [0.14, DOOR_HEIGHT, 1.2]
};

/** Invisible stop behind the animated door; the exterior is outside this bounded prototype. */
export const SERVICE_EXIT_STOP: BoxDefinition = {
    name: 'service-exit-prototype-boundary',
    position: [30.55, DOOR_HEIGHT / 2, 6.5],
    size: [0.15, DOOR_HEIGHT, 1.2]
};

export type PropPlacement = {
    readonly id: HospitalModelId;
    readonly name: string;
    /** Footprint centre on the floor. */
    readonly at: readonly [number, number];
    readonly yaw: number;
    /** Optional ceiling/wall orientation for decorative models. */
    readonly pitch?: number;
    readonly roll?: number;
    /** Stable authored collider when a replacement visual must not invalidate version-1 saves. */
    readonly collisionSize?: Vector3Tuple;
    /** Lift above the floor (items resting on furniture). */
    readonly y?: number;
    /** Decorative only: no collision (small items resting on furniture). */
    readonly decor?: boolean;
};

export const HOSPITAL_PROPS: readonly PropPlacement[] = [
    // Patient room: two clinical beds, bedside furniture and recently used monitoring equipment.
    {
        id: 'wardBedRaised',
        name: 'bed-017',
        at: [3.0, 1.35],
        yaw: 0,
        collisionSize: [1.07, 0.7, 2.1]
    },
    { id: 'wardBed', name: 'bed-018', at: [6.4, 1.35], yaw: 0, collisionSize: [1.07, 0.7, 2.1] },
    { id: 'patientMonitor', name: 'patient-monitor', at: [1.35, 1.15], yaw: -12, decor: true },
    { id: 'ivStand', name: 'patient-iv-stand', at: [4.25, 1.05], yaw: 12, decor: true },
    { id: 'privacyCurtain', name: 'patient-curtain', at: [7.2, 1.9], yaw: 0, decor: true },
    { id: 'bedsideTable', name: 'bedside-left', at: [4.55, 0.55], yaw: 0 },
    { id: 'bedsideTable', name: 'bedside-right', at: [7.5, 0.55], yaw: 0 },
    { id: 'tableLamp', name: 'bedside-lamp', at: [4.55, 0.55], yaw: 0, y: 0.62, decor: true },
    { id: 'waitingChair', name: 'visitor-chair', at: [1.2, 3.9], yaw: 140 },
    { id: 'bin', name: 'patient-bin', at: [7.4, 4.4], yaw: 0 },
    // Ward office: desk under the north wall, file cabinets along the east wall.
    { id: 'desk', name: 'ward-desk', at: [12.5, 0.65], yaw: 0 },
    { id: 'firstAid', name: 'ward-first-aid', at: [12.85, 0.65], yaw: 0, y: 0.78, decor: true },
    { id: 'deskChair', name: 'ward-chair', at: [12.5, 1.55], yaw: 180 },
    { id: 'fileCabinet', name: 'ward-cabinet-a', at: [15.5, 2.0], yaw: 90 },
    { id: 'fileCabinet', name: 'ward-cabinet-b', at: [15.5, 3.1], yaw: 90 },
    { id: 'bin', name: 'ward-bin', at: [9.2, 4.4], yaw: 0 },
    // Security station: two desks, monitors and an equipment cabinet.
    { id: 'desk', name: 'security-desk', at: [20.0, 0.65], yaw: 0 },
    { id: 'desk', name: 'security-desk-spare', at: [22.6, 0.65], yaw: 0 },
    { id: 'deskChair', name: 'security-chair', at: [20.0, 1.55], yaw: 180 },
    { id: 'fileCabinet', name: 'security-cabinet', at: [23.5, 2.6], yaw: 90 },
    // Maintenance room.
    { id: 'sideTable', name: 'workbench', at: [9.3, 12.4], yaw: 0 },
    { id: 'fileCabinet', name: 'maintenance-shelf-a', at: [8.6, 9.0], yaw: 90 },
    { id: 'fileCabinet', name: 'maintenance-shelf-b', at: [8.6, 10.1], yaw: 90 },
    { id: 'bin', name: 'maintenance-bin', at: [15.2, 9.0], yaw: 0 },
    // Former waiting bay: an abandoned procedure station visible from the corridor.
    { id: 'operatingTable', name: 'procedure-table', at: [4.0, 10.65], yaw: 0, decor: true },
    { id: 'anaesthesiaMachine', name: 'procedure-anaesthesia', at: [6.5, 10.2], yaw: -18, decor: true },
    { id: 'instrumentTrolley', name: 'procedure-trolley', at: [2.0, 10.35], yaw: 18, decor: true },
    {
        id: 'surgicalLamp',
        name: 'procedure-surgical-lamp',
        at: [4.0, 10.55],
        yaw: 12,
        pitch: 180,
        y: HOSPITAL_CEILING - 0.08,
        decor: true
    },
    {
        id: 'theatreColumn',
        name: 'procedure-service-column',
        at: [6.25, 10.9],
        yaw: -20,
        pitch: 180,
        y: HOSPITAL_CEILING - 0.08,
        decor: true
    },
    { id: 'privacyCurtain', name: 'procedure-curtain', at: [1.25, 10.4], yaw: 0, decor: true },
    { id: 'waitingChair', name: 'waiting-chair-abandoned', at: [6.7, 12.25], yaw: 155 },
    { id: 'wheelchair', name: 'wheelchair', at: [0.85, 12.0], yaw: 25 },
    // Corridor dressing.
    { id: 'wheelchair', name: 'corridor-wheelchair', at: [26.5, 7.3], yaw: 90 },
    { id: 'bin', name: 'corridor-bin', at: [17.4, 7.6], yaw: 0 }
];

/** Collision footprint of a prop: calibrated model dimensions rotated by its yaw. */
export const propFootprint = (id: HospitalModelId, yaw: number): Vector3Tuple => {
    const { dims, scale } = HOSPITAL_MODELS[id];
    const rad = (yaw * Math.PI) / 180;
    const w = dims[0] * scale;
    const d = dims[2] * scale;
    const width = Math.abs(Math.cos(rad)) * w + Math.abs(Math.sin(rad)) * d;
    const depth = Math.abs(Math.sin(rad)) * w + Math.abs(Math.cos(rad)) * d;
    return [width, dims[1] * scale, depth];
};

export const propSolid = (prop: PropPlacement): BoxDefinition => {
    const size = prop.collisionSize ?? propFootprint(prop.id, prop.yaw);
    return { name: prop.name, position: [prop.at[0], (prop.y ?? 0) + size[1] / 2, prop.at[1]], size };
};

/** The three breaker switches, the notice board and the interactive furniture ids. */
export const BREAKER_SWITCHES = [
    { id: 'lights', name: 'breaker-lights', position: [11.2, 1.5, 12.78] },
    { id: 'security', name: 'breaker-security', position: [12.0, 1.5, 12.78] },
    { id: 'door', name: 'breaker-door', position: [12.8, 1.5, 12.78] }
] as const;
export const BREAKER_SWITCH_SIZE: Vector3Tuple = [0.28, 0.42, 0.12];

export const NOTICE_BOARD: BoxDefinition = {
    name: 'maintenance-board',
    position: [6.3, 1.6, 5.14],
    size: [1.4, 0.9, 0.08]
};

export type HospitalStation = { readonly id: string; readonly label: string; readonly position: Vector3Tuple };
const propStation = (name: string, id: string, label: string): HospitalStation => {
    const prop = HOSPITAL_PROPS.find((item) => item.name === name);
    if (!prop) throw new Error(`Missing hospital station prop: ${name}`);
    return { id, label, position: [prop.at[0], 0.4, prop.at[1]] };
};

/** Canonical next-objective positions shared by navigation, the map and tests. */
export const HOSPITAL_STATIONS: Record<string, HospitalStation> = {
    wristband: propStation('bed-017', 'wristband', 'Patient 017 bed'),
    file: propStation('ward-desk', 'file', 'Ward office'),
    power: { id: 'power', label: 'Breaker panel', position: [12.0, 1.5, 12.78] },
    recording: propStation('security-desk', 'recording', 'Security station'),
    exit: { id: 'exit', label: 'Service exit', position: [29.9, 1.3, 6.5] }
};

export type HospitalMapDefinition = {
    readonly bounds: { readonly x: readonly [number, number]; readonly z: readonly [number, number] };
    readonly walls: readonly {
        readonly x: number;
        readonly z: number;
        readonly width: number;
        readonly depth: number;
    }[];
    readonly rooms: readonly { readonly label: string; readonly x: number; readonly z: number }[];
};

/** Floor-cut projection: lintels are excluded so every real doorway stays open on the HUD map. */
export const HOSPITAL_MAP: HospitalMapDefinition = {
    bounds: { x: [0, 30], z: [0, 13] },
    walls: HOSPITAL_WALLS.filter(({ position }) => position[1] < 2).map(({ position, size }) => ({
        x: position[0],
        z: position[2],
        width: size[0],
        depth: size[2]
    })),
    rooms: [
        { label: 'PATIENT 017', x: 4, z: 2.7 },
        { label: 'WARD OFFICE', x: 12, z: 2.7 },
        { label: 'SECURITY', x: 20, z: 2.7 },
        { label: 'PROCEDURE', x: 4, z: 10.7 },
        { label: 'MAINTENANCE', x: 12, z: 10.7 }
    ]
};

export const HOSPITAL_SOLIDS: readonly BoxDefinition[] = [
    ...HOSPITAL_WALLS,
    HOSPITAL_CEILING_SLAB,
    SERVICE_DOOR,
    SERVICE_EXIT_STOP,
    NOTICE_BOARD,
    ...HOSPITAL_PROPS.filter((prop) => !prop.decor).map(propSolid),
    ...BREAKER_SWITCHES.map(({ name, position }) => ({
        name,
        position: [position[0], position[1], position[2]] as Vector3Tuple,
        size: BREAKER_SWITCH_SIZE
    }))
];

/** Same separating-axis tolerance as the other areas (Ammo contact penetration). All hospital solids are axis-aligned. */
const overlaps = ([x, y, z]: readonly number[], box: BoxDefinition): boolean => {
    const tolerance = 0.05;
    const [hx, hy, hz] = CHARACTER_COLLISION.halfExtents;
    return (
        Math.abs(y + CHARACTER_COLLISION.offset[1] - box.position[1]) < hy + box.size[1] / 2 - tolerance &&
        Math.abs(x - box.position[0]) < hx + box.size[0] / 2 - tolerance &&
        Math.abs(z - box.position[2]) < hz + box.size[2] / 2 - tolerance
    );
};

export const isHospitalPosition = (value: unknown): value is readonly [number, number, number] => {
    if (!Array.isArray(value) || value.length !== 3 || !value.every((n) => typeof n === 'number' && Number.isFinite(n)))
        return false;
    const [x, y, z] = value as [number, number, number];
    if (y < 0.95 || y > 1.8) return false;
    if (
        x < HOSPITAL_BOUNDS.x[0] + CHARACTER_COLLISION.halfExtents[0] ||
        x > HOSPITAL_BOUNDS.x[1] - CHARACTER_COLLISION.halfExtents[0] ||
        z < HOSPITAL_BOUNDS.z[0] + CHARACTER_COLLISION.halfExtents[2] ||
        z > HOSPITAL_BOUNDS.z[1] - CHARACTER_COLLISION.halfExtents[2]
    )
        return false;
    return !HOSPITAL_SOLIDS.some((box) => overlaps(value, box));
};
