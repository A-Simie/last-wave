import { modelTuning } from './modelTuning.ts';

/**
 * Calibrated South Ward props. `min`/`max` are the decoded vertex bounds recorded in
 * scripts/hospital.prepared.json; `size` is the intended real-world height in metres. Kenney's furniture
 * kit is modelled at roughly half real scale, so every prop is scaled to a believable hospital size.
 */
type Bounds = { min: readonly [number, number, number]; max: readonly [number, number, number] };

const fit = (file: string, { min, max }: Bounds, size: number, yaw = 0) =>
    modelTuning(
        file,
        [max[0] - min[0], max[1] - min[1], max[2] - min[2]],
        [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2],
        -min[1],
        size,
        'height',
        yaw
    );

export const HOSPITAL_MODELS = {
    bed: fit('bed.glb', { min: [0.385, 0, -1.125], max: [0.956, 0.375, 0] }, 0.7),
    bedsideTable: fit('bedsideTable.glb', { min: [-0.01, 0, -0.205], max: [0.256, 0.263, 0.012] }, 0.62),
    tableLamp: fit('tableLamp.glb', { min: [-0.016, 0, -0.148], max: [0.136, 0.314, 0.028] }, 0.38),
    deskChair: fit('deskChair.glb', { min: [0, 0, -0.314], max: [0.335, 0.608, 0] }, 0.95),
    desk: fit('desk.glb', { min: [-0.01, 0, -0.38], max: [0.724, 0.384, 0.012] }, 0.76),
    monitor: fit('monitor.glb', { min: [0, 0, -0.104], max: [0.393, 0.294, 0] }, 0.4),
    fileCabinet: fit('fileCabinet.glb', { min: [0, 0, -0.25], max: [0.4, 0.85, 0] }, 1.85),
    bin: fit('bin.glb', { min: [-0.104, 0, -0.112], max: [0.104, 0.428, 0.122] }, 0.6),
    plant: fit('plant.glb', { min: [-0.106, 0, -0.121], max: [0.106, 0.654, 0.121] }, 1.1),
    waitingChair: fit('waitingChair.glb', { min: [0, 0, -0.41], max: [0.49, 0.46, 0] }, 0.8),
    sideTable: fit('sideTable.glb', { min: [-0.01, 0, -0.21], max: [0.524, 0.384, 0.01] }, 0.7),
    firstAid: fit('firstAid.glb', { min: [-0.781, -0.602, -0.367], max: [0.782, 0.757, 0.367] }, 0.38),
    wheelchair: fit('wheelchair.glb', { min: [-12.146, -0.109, -3.72], max: [10.731, 20.795, 8.109] }, 0.95)
};

export type HospitalModelId = keyof typeof HOSPITAL_MODELS;

/** PBR surface sets served from public/assets/hospital/textures (Poly Haven, CC0). */
export const HOSPITAL_SURFACES = {
    floor: { maps: ['diff', 'nor_gl', 'rough'], tile: 1.9 },
    wall: { maps: ['diff', 'nor_gl', 'rough'], tile: 3 },
    ceiling: { maps: ['diff', 'nor_gl'], tile: 2 }
} as const;

export type HospitalSurfaceId = keyof typeof HOSPITAL_SURFACES;
