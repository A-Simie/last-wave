import { Color, Entity, Quat, StandardMaterial } from 'playcanvas';
import type { AppBase } from 'playcanvas';

import type { HospitalAssets } from '../../core/HospitalAssets';
import type { Vector3Tuple } from '../../data/foundation';
import { HOSPITAL_MODELS, HOSPITAL_SURFACES } from '../../data/hospitalModels';
import type { HospitalSurfaceId } from '../../data/hospitalModels';
import { createCanvasPanel } from '../../scenes/createCanvasPanel';
import { createModelInstance } from '../../scenes/createModelInstance';
import { createTextSign } from '../../scenes/createTextSign';
import { createMaterial, createBoxVisual, createStaticBody, createStaticBox } from '../../scenes/primitives';
import type { InteractionSystem } from '../../systems/InteractionSystem';
import type { InventorySystem } from '../../systems/InventorySystem';
import type { QuestSystem } from '../../systems/QuestSystem';

import {
    AUDIO_RECORDER,
    HOSPITAL_TARGETS,
    INTERCOM_LINES,
    MAINTENANCE_NOTE,
    PATIENT_FILE,
    SERVICE_KEYCARD,
    TRANSFER_RECORDING,
    WRISTBAND
} from './hospital';
import type { ClueDefinition } from './hospital';
import {
    BREAKER_SWITCHES,
    BREAKER_SWITCH_SIZE,
    DOORWAYS,
    DOOR_CLEARANCE,
    HOSPITAL_CEILING,
    HOSPITAL_CEILING_SLAB,
    HOSPITAL_GROUND,
    HOSPITAL_PROPS,
    HOSPITAL_WALLS,
    NOTICE_BOARD,
    SERVICE_DOOR,
    SERVICE_EXIT_STOP,
    propSolid
} from './hospitalLayout';
import { BREAKER_LABELS } from './hospitalPower';
import type { BreakerId, HospitalPower } from './hospitalPower';

type Options = {
    app: AppBase;
    root: Entity;
    assets: HospitalAssets;
    interactions: InteractionSystem;
    quest: QuestSystem;
    inventory: InventorySystem;
    power: HospitalPower;
    showClue: (clue: ClueDefinition, revisit: boolean) => void;
    /** Fewer lights/roots on phones. */
    compact: boolean;
    /** Reduced motion: no flicker, no moving footage. */
    steady: boolean;
};

type FlickerMode = 'steady' | 'faulty' | 'dying';

/** Faces a canvas panel toward a yaw (0 = +z, 90 = +x, 180 = -z, 270 = -x) so its text reads correctly from the front. */
const facePanel = (panel: Entity, yaw: number) =>
    panel.setLocalRotation(new Quat().setFromEulerAngles(0, yaw, 0).mul(new Quat().setFromEulerAngles(90, 0, 0)));

const drawVitals = (context: CanvasRenderingContext2D, w: number, h: number, time: number) => {
    context.fillStyle = '#030b0a';
    context.fillRect(0, 0, w, h);
    context.strokeStyle = '#54e99a';
    context.lineWidth = 3;
    context.beginPath();
    const pulse = (x: number) => {
        const phase = (((x / 72 + time * 0.65) % 1) + 1) % 1;
        if (phase < 0.42) return 0;
        if (phase < 0.48) return (phase - 0.42) * 55;
        if (phase < 0.53) return 3.3 - (phase - 0.48) * 100;
        if (phase < 0.59) return -1.7 + (phase - 0.53) * 28;
        return 0;
    };
    for (let x = 0; x <= w; x += 2) {
        const y = h * 0.48 - pulse(x) * h * 0.055;
        if (x === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
    }
    context.stroke();
    context.fillStyle = '#9cf7c4';
    context.font = 'bold 22px ui-monospace, monospace';
    context.fillText('017', 12, 26);
    context.font = 'bold 36px ui-monospace, monospace';
    context.fillText('72', w - 62, 40);
    context.fillStyle = '#d8b978';
    context.font = '14px ui-monospace, monospace';
    context.fillText('PAIR ACTIVE', 12, h - 12);
};

const drawFootage = (context: CanvasRenderingContext2D, w: number, h: number, time: number, powered: boolean) => {
    context.fillStyle = '#04070a';
    context.fillRect(0, 0, w, h);
    if (!powered) {
        context.fillStyle = 'rgba(120,140,150,0.05)';
        for (let i = 0; i < 40; i++)
            context.fillRect(((i * 97 + Math.floor(time * 6) * 31) % w) | 0, (i * 53) % h, 3, 1);
        return;
    }
    const gradient = context.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, '#16322d');
    gradient.addColorStop(1, '#0a1614');
    context.fillStyle = gradient;
    context.fillRect(0, 0, w, h);
    // Corridor perspective lines.
    context.strokeStyle = 'rgba(140,200,180,0.35)';
    context.lineWidth = 2;
    for (const [x0, y0, x1, y1] of [
        [0, 0, w * 0.34, h * 0.34],
        [w, 0, w * 0.66, h * 0.34],
        [0, h, w * 0.34, h * 0.66],
        [w, h, w * 0.66, h * 0.66]
    ] as const) {
        context.beginPath();
        context.moveTo(x0, y0);
        context.lineTo(x1, y1);
        context.stroke();
    }
    context.strokeRect(w * 0.34, h * 0.34, w * 0.32, h * 0.32);
    // Two covered beds roll beneath the camera; faces stay obscured.
    const progress = (time * 0.12) % 1;
    for (const [index, offset] of [0, 0.26].entries()) {
        const x = (progress - offset) * (w + 220) - 120;
        context.fillStyle = index ? '#37505a' : '#3d5d68';
        context.fillRect(x, h * 0.58, 130, 36);
        context.fillStyle = '#c9d7d3';
        context.fillRect(x + 6, h * 0.58 - 10, 96, 12);
        context.fillStyle = '#10181b';
        context.fillRect(x + 10, h * 0.58 + 36, 8, 22);
        context.fillRect(x + 110, h * 0.58 + 36, 8, 22);
    }
    context.fillStyle = 'rgba(0,0,0,0.18)';
    for (let y = 0; y < h; y += 4) context.fillRect(0, y, w, 1);
    context.fillStyle = '#d9efe6';
    context.font = 'bold 20px monospace';
    context.fillText('CAM 04 — CORRIDOR B', 14, 28);
    context.fillText('TRANSFER 017 / 018', 14, h - 18);
    context.fillStyle = '#f0b46a';
    context.fillText(`REC ${String(Math.floor(time) % 60).padStart(2, '0')}`, w - 98, 28);
    context.fillStyle = '#9fb7b0';
    context.fillText('03:12:44', w - 118, h - 18);
};

const drawWindow = (canvas: HTMLCanvasElement) => {
    const context = canvas.getContext('2d')!;
    const { width, height } = canvas;
    const sky = context.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#e5e0bd');
    sky.addColorStop(1, '#81947e');
    context.fillStyle = sky;
    context.fillRect(0, 0, width, height);
    let seed = 20261118;
    const random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    };
    for (let i = 0; i < 70; i++) {
        context.fillStyle = ['#1c3a2a', '#244a34', '#16301f', '#2f5a3c'][i % 4]!;
        context.beginPath();
        context.ellipse(random() * width, random() * height, 14 + random() * 44, 8 + random() * 26, random() * 3, 0, 7);
        context.fill();
    }
    context.fillStyle = '#10241a';
    context.fillRect(width * 0.12, 0, 14, height);
    context.fillRect(width * 0.66, 0, 20, height);
    context.strokeStyle = 'rgba(58,48,35,0.18)';
    context.lineWidth = 2;
    for (let x = 20; x < width; x += 46) {
        context.beginPath();
        context.moveTo(x, 0);
        context.bezierCurveTo(x - 8, height * 0.3, x + 10, height * 0.65, x - 2, height);
        context.stroke();
    }
};

export const createHospitalWard = ({
    app,
    root,
    assets,
    interactions,
    quest,
    inventory,
    power,
    showClue,
    compact,
    steady
}: Options) => {
    const device = app.graphicsDevice;
    const world = new Entity('south-ward');
    root.addChild(world);
    const disposables: { destroy: () => void }[] = [];
    const own = <T extends { destroy: () => void }>(item: T) => {
        disposables.push(item);
        return item;
    };
    root.once('destroy', () => disposables.forEach((item) => item.destroy()));

    // ---- Materials -----------------------------------------------------------------------------------
    const cache = new Map<string, StandardMaterial>();
    const surface = (id: HospitalSurfaceId, width: number, height: number, tint: Color, gloss = 0.7) => {
        const tile = HOSPITAL_SURFACES[id].tile;
        const u = Math.max(0.25, Math.round((width / tile) * 4) / 4);
        const v = Math.max(0.25, Math.round((height / tile) * 4) / 4);
        const key = `${id}:${u}:${v}`;
        let material = cache.get(key);
        if (material) return material;
        material = own(new StandardMaterial());
        material.name = `hospital-${key}`;
        const set = assets.textures[id];
        material.diffuse = tint;
        material.diffuseMap = set.diff ?? null;
        material.diffuseMapTiling.set(u, v);
        if (set.nor_gl) {
            material.normalMap = set.nor_gl;
            material.normalMapTiling.set(u, v);
            material.bumpiness = 0.9;
        }
        if (set.rough) {
            material.glossMap = set.rough;
            material.glossInvert = true;
            material.glossMapChannel = 'r';
            material.glossMapTiling.set(u, v);
        }
        material.useMetalness = true;
        material.metalness = 0;
        material.gloss = gloss;
        material.update();
        cache.set(key, material);
        return material;
    };
    const solid = (name: string, [r, g, b]: Vector3Tuple, gloss = 0.5) => {
        const material = own(createMaterial(name, r, g, b));
        material.useMetalness = true;
        material.metalness = 0;
        material.gloss = gloss;
        material.update();
        return material;
    };
    const emissive = (name: string, color: Color, intensity: number) => {
        const material = own(new StandardMaterial());
        material.name = name;
        material.diffuse = new Color(0.02, 0.02, 0.02);
        material.emissive = color;
        material.emissiveIntensity = intensity;
        material.update();
        return material;
    };
    const steel = solid('hospital-steel', [0.13, 0.15, 0.14], 0.35);
    const dark = solid('hospital-dark', [0.025, 0.032, 0.03], 0.22);

    // ---- Shell ---------------------------------------------------------------------------------------
    const floor = createStaticBox(
        world,
        HOSPITAL_GROUND,
        surface('floor', HOSPITAL_GROUND.size[0], HOSPITAL_GROUND.size[2], new Color(0.38, 0.4, 0.34), 0.3)
    );
    floor.name = 'hospital-floor';
    createStaticBox(
        world,
        HOSPITAL_CEILING_SLAB,
        surface(
            'ceiling',
            HOSPITAL_CEILING_SLAB.size[0],
            HOSPITAL_CEILING_SLAB.size[2],
            new Color(0.46, 0.44, 0.39),
            0.12
        )
    );
    for (const wall of HOSPITAL_WALLS) {
        const length = Math.max(wall.size[0], wall.size[2]);
        createStaticBox(world, wall, surface('wall', length, wall.size[1], new Color(0.48, 0.54, 0.46), 0.18));
    }
    for (const { name, axis, line, gap } of DOORWAYS) {
        for (const edge of gap) {
            const jamb = createBoxVisual(
                world,
                `${name}-jamb`,
                axis === 'x' ? [edge, DOOR_CLEARANCE / 2, line] : [line, DOOR_CLEARANCE / 2, edge],
                axis === 'x' ? [0.1, DOOR_CLEARANCE, 0.3] : [0.3, DOOR_CLEARANCE, 0.1],
                steel
            );
            jamb.render!.castShadows = false;
        }
    }

    // ---- Decay layers --------------------------------------------------------------------------------
    const dado = solid('hospital-dado', [0.12, 0.2, 0.16], 0.08);
    const damp = solid('hospital-damp', [0.08, 0.105, 0.085], 0.03);
    const peeled = solid('hospital-peeled-plaster', [0.33, 0.32, 0.27], 0.04);
    const rust = solid('hospital-rust', [0.28, 0.115, 0.045], 0.12);
    const dust = solid('hospital-floor-dust', [0.17, 0.18, 0.15], 0.02);
    const wallStrip = (name: string, x: number, z: number, width: number, depth: number) =>
        createBoxVisual(world, name, [x, 0.68, z], [width, 1.26, depth], dado);
    // Keep every real opening readable while giving the corridor the reference image's dark green lower wall.
    for (const [name, x, z, width, depth] of [
        ['patient-dado', 4, 0.115, 7.72, 0.025],
        ['office-dado', 12, 0.115, 7.72, 0.025],
        ['security-dado', 20, 0.115, 7.72, 0.025],
        ['corridor-north-a', 1.65, 5.115, 3.1, 0.025],
        ['corridor-north-b', 8, 5.115, 6.4, 0.025],
        ['corridor-north-c', 16, 5.115, 6.4, 0.025],
        ['corridor-north-d', 25.3, 5.115, 9.1, 0.025],
        ['corridor-south-a', 7.2, 7.885, 1.4, 0.025],
        ['corridor-south-b', 9.7, 7.885, 2.9, 0.025],
        ['corridor-south-c', 21.3, 7.885, 17.3, 0.025],
        ['procedure-dado', 4, 12.885, 7.72, 0.025],
        ['maintenance-dado', 12, 12.885, 7.72, 0.025]
    ] as const)
        wallStrip(name, x, z, width, depth);

    const stain = (
        name: string,
        position: readonly [number, number, number],
        size: readonly [number, number, number],
        material = damp
    ) => {
        const patch = createBoxVisual(world, name, [...position], [...size], material);
        patch.render!.castShadows = false;
        return patch;
    };
    for (const [index, [position, size]] of (
        [
            [
                [0.125, 1.75, 2.2],
                [0.025, 1.6, 0.48]
            ],
            [
                [0.125, 2.25, 10.8],
                [0.025, 1.05, 0.7]
            ],
            [
                [7.875, 1.9, 3.8],
                [0.025, 1.35, 0.42]
            ],
            [
                [16.125, 2.15, 2.2],
                [0.025, 0.95, 0.62]
            ],
            [
                [23.875, 1.7, 3.6],
                [0.025, 1.5, 0.44]
            ],
            [
                [10.5, 2.65, 5.12],
                [0.72, 0.3, 0.025]
            ],
            [
                [21.8, 2.5, 5.12],
                [1.15, 0.36, 0.025]
            ],
            [
                [13.8, 2.4, 7.88],
                [0.65, 0.5, 0.025]
            ],
            [
                [4.8, 2.55, 12.88],
                [1.4, 0.28, 0.025]
            ]
        ] as const
    ).entries())
        stain(`wall-damp-${index}`, position, size, index % 3 === 0 ? peeled : damp);

    for (const [index, [x, z, w, d]] of (
        [
            [3.8, 3.65, 1.9, 0.55],
            [11.2, 6.45, 2.6, 0.42],
            [18.8, 6.7, 3.2, 0.48],
            [5.2, 10.4, 1.5, 0.55],
            [12.8, 10.8, 1.9, 0.5],
            [26.5, 6.25, 1.2, 0.38]
        ] as const
    ).entries())
        stain(`floor-grime-${index}`, [x, 0.014, z], [w, 0.012, d], dust);
    // Exposed ceiling rails and a rusted pipe pull the eye through the long corridor.
    for (const [index, x] of [3, 9, 15, 21, 27].entries())
        stain(`ceiling-crossbar-${index}`, [x, 3.04, 6.5], [0.09, 0.08, 2.75], index % 2 ? rust : steel);
    stain('corridor-pipe', [15, 2.91, 7.35], [27.5, 0.07, 0.07], rust);
    if (!compact) {
        stain('fallen-plaster-a', [7.25, 0.08, 4.25], [0.34, 0.12, 0.26], peeled);
        stain('fallen-plaster-b', [14.6, 0.07, 6.15], [0.48, 0.1, 0.22], peeled);
        stain('fallen-plaster-c', [1.1, 0.09, 9.0], [0.4, 0.14, 0.32], peeled);
    }

    // ---- Props ---------------------------------------------------------------------------------------
    const bodies = new Map<string, Entity>();
    for (const prop of HOSPITAL_PROPS) {
        const box = propSolid(prop);
        const model = createModelInstance(assets.models[prop.id], HOSPITAL_MODELS[prop.id], prop.name);
        if (prop.decor) {
            world.addChild(model.root);
            model.root.setPosition(prop.at[0], prop.y ?? 0, prop.at[1]);
            model.root.setEulerAngles(prop.pitch ?? 0, prop.yaw, prop.roll ?? 0);
            continue;
        }
        const body = createStaticBody(world, box);
        body.addChild(model.root);
        model.root.setLocalPosition(0, -box.size[1] / 2, 0);
        model.root.setLocalEulerAngles(0, prop.yaw, 0);
        bodies.set(prop.name, body);
    }

    // Patient 017's bed looks recently used; the second bed remains colder and more clinical.
    for (const name of ['bed-017', 'bed-018']) {
        const body = bodies.get(name)!;
        const blanketMaterial = solid(
            `${name}-blanket-material`,
            name === 'bed-017' ? [0.19, 0.31, 0.33] : [0.32, 0.36, 0.35],
            0.08
        );
        createBoxVisual(body, `${name}-blanket`, [0, 0.39, 0.22], [0.82, 0.055, 1.22], blanketMaterial);
        if (name === 'bed-017') {
            createBoxVisual(body, `${name}-blanket-fold-a`, [-0.22, 0.43, 0.13], [0.12, 0.04, 1.06], blanketMaterial);
            createBoxVisual(body, `${name}-blanket-fold-b`, [0.18, 0.425, 0.28], [0.09, 0.035, 0.92], blanketMaterial);
        }
    }

    const vitalsCanvas = document.createElement('canvas');
    vitalsCanvas.width = 256;
    vitalsCanvas.height = 150;
    const vitalsContext = vitalsCanvas.getContext('2d')!;
    const vitalsScreen = createCanvasPanel(world, device, 'patient-vitals', vitalsCanvas, 0.25, 0.145);
    world.addChild(vitalsScreen.panel);
    vitalsScreen.panel.setLocalPosition(1.35, 1.38, 1.36);
    facePanel(vitalsScreen.panel, -12);
    let vitalsClock = 0;
    let vitalsRedraw = 0;
    const redrawVitals = () => {
        drawVitals(vitalsContext, vitalsCanvas.width, vitalsCanvas.height, steady ? 2.1 : vitalsClock);
        vitalsScreen.redraw();
    };
    redrawVitals();

    // ---- High ward windows ---------------------------------------------------------------------------
    const windowCanvas = document.createElement('canvas');
    windowCanvas.width = 512;
    windowCanvas.height = 220;
    drawWindow(windowCanvas);
    for (const [index, x] of [1.55, 3.85, 6.15].entries()) {
        const panel = createCanvasPanel(world, device, `patient-window-${index}`, windowCanvas, 1.72, 0.72);
        world.addChild(panel.panel);
        panel.panel.setLocalPosition(x, 2.36, 0.108);
        facePanel(panel.panel, 0);
        createBoxVisual(world, `window-${index}-top`, [x, 2.76, 0.12], [1.88, 0.08, 0.07], steel);
        createBoxVisual(world, `window-${index}-bottom`, [x, 1.96, 0.12], [1.88, 0.08, 0.07], steel);
        createBoxVisual(world, `window-${index}-left`, [x - 0.9, 2.36, 0.12], [0.08, 0.84, 0.07], steel);
        createBoxVisual(world, `window-${index}-right`, [x + 0.9, 2.36, 0.12], [0.08, 0.84, 0.07], steel);
        for (const offset of [-0.58, -0.29, 0, 0.29, 0.58])
            createBoxVisual(world, `window-${index}-bar`, [x + offset, 2.36, 0.085], [0.025, 0.78, 0.025], steel);
    }
    createBoxVisual(world, 'window-sill', [3.85, 1.9, 0.22], [6.55, 0.08, 0.24], steel);
    // Pale floor patches make the window direction readable even on compact devices without shadows.
    const windowGlow = emissive('hospital-window-glow', new Color(0.43, 0.55, 0.45), 0.18);
    for (const [index, x] of [1.55, 3.85, 6.15].entries())
        createBoxVisual(world, `window-light-patch-${index}`, [x + 0.35, 0.018, 3.55], [1.25, 0.012, 2.2], windowGlow);

    // A little growth still ties South Ward to wooded Kiroween, but decay and medical equipment lead the image.
    const bark = solid('hospital-root', [0.12, 0.085, 0.052], 0.08);
    const moss = solid('hospital-moss', [0.045, 0.09, 0.04], 0.03);
    const roots: [Vector3Tuple, Vector3Tuple, number][] = [
        [[7.76, 1.28, 0.16], [0.055, 1.45, 0.06], -7],
        [[7.72, 2.48, 0.14], [0.04, 0.72, 0.045], 28],
        [[0.16, 1.2, 11.8], [0.065, 1.55, 0.07], 0]
    ];
    for (const [index, [position, scale, tilt]] of roots.slice(0, compact ? 2 : roots.length).entries()) {
        const root3 = new Entity(`root-${index}`);
        world.addChild(root3);
        root3.setLocalPosition(...position);
        root3.setLocalScale(...scale);
        root3.setLocalEulerAngles(0, 0, tilt);
        root3.addComponent('render', { type: 'capsule', material: bark, castShadows: false });
    }
    createBoxVisual(world, 'moss-patch-a', [7.45, 0.012, 0.35], [0.75, 0.02, 0.32], moss);
    createBoxVisual(world, 'moss-patch-b', [0.32, 0.012, 11.75], [0.34, 0.02, 0.95], moss);

    // ---- Lights --------------------------------------------------------------------------------------
    type Lamp = { light: Entity; base: number; mode: FlickerMode; seed: number; scale: () => number };
    const lamps: Lamp[] = [];
    const lamp = (
        name: string,
        position: Vector3Tuple,
        color: Color,
        intensity: number,
        range: number,
        mode: FlickerMode = 'steady',
        scale: () => number = () => 1
    ) => {
        const light = new Entity(name);
        world.addChild(light);
        light.setLocalPosition(...position);
        light.addComponent('light', { type: 'omni', color, intensity, range, castShadows: false });
        const record: Lamp = { light, base: intensity, mode, seed: lamps.length * 1.7, scale };
        lamps.push(record);
        return record;
    };
    const warm = new Color(1, 0.9, 0.74);
    const cool = new Color(0.72, 0.9, 0.95);
    const fixtureMaterial = emissive('ceiling-fixture', new Color(0.78, 0.75, 0.62), 0.58);
    const fixture = (x: number, z: number) =>
        createBoxVisual(world, 'ceiling-fixture', [x, HOSPITAL_CEILING - 0.04, z], [1.3, 0.05, 0.3], fixtureMaterial);
    for (const [index, x] of [3, 9, 15, 21, 27].entries()) {
        if (compact && index % 2) continue;
        fixture(x, 6.5);
        lamp(
            `corridor-light-${index}`,
            [x, HOSPITAL_CEILING - 0.35, 6.5],
            index < 2 ? warm : cool,
            index === 0 ? 0.62 : index === 2 ? 0.38 : 0.3,
            6,
            index === 2 ? 'faulty' : index >= 3 ? 'dying' : 'steady'
        );
    }
    fixture(4, 2.5);
    lamp('patient-light', [4, HOSPITAL_CEILING - 0.4, 2.5], warm, 0.48, 5.5);
    lamp('ward-daylight-fill', [4, 2.3, 1.9], new Color(0.82, 0.8, 0.62), 0.95, 7.2);
    fixture(12, 2.6);
    lamp('office-light', [12, HOSPITAL_CEILING - 0.4, 2.6], warm, 0.42, 5.5);
    fixture(12, 10.5);
    lamp('maintenance-light', [12, HOSPITAL_CEILING - 0.4, 10.5], warm, 0.3, 5.2, 'faulty');
    fixture(4, 10.5);
    lamp('procedure-fill', [4, HOSPITAL_CEILING - 0.4, 10.5], cool, 0.28, 4.5, 'dying');
    lamp('procedure-surgical-fill', [4, 2.25, 10.5], new Color(0.72, 0.86, 0.8), 0.92, 4.6);
    lamp('corridor-fill-west', [8, 2.1, 6.5], new Color(0.62, 0.66, 0.55), 0.22, 9);
    lamp('corridor-fill-east', [21, 2.1, 6.5], new Color(0.56, 0.62, 0.55), 0.2, 9);
    const securityFixture = emissive('security-fixture', new Color(0.85, 1, 0.9), 0);
    createBoxVisual(world, 'security-fixture', [20, HOSPITAL_CEILING - 0.04, 2.5], [1.3, 0.05, 0.3], securityFixture);
    let securityGlow = power.isOn('security') ? 1 : 0;
    lamp('security-light', [20, HOSPITAL_CEILING - 0.4, 2.5], cool, 0.58, 6, 'steady', () => securityGlow);
    lamp('bedside-lamp-light', [4.55, 1.2, 0.7], new Color(1, 0.7, 0.4), 0.42, 3.2);
    const exitLamp = lamp('exit-light', [28.6, 2.3, 6.5], new Color(0.7, 1, 0.8), 0.35, 5);

    // Hard daylight through the clerestory windows, plus a focused pool over the abandoned procedure table.
    const spot = (
        name: string,
        position: Vector3Tuple,
        euler: Vector3Tuple,
        color: Color,
        intensity: number,
        range: number,
        inner: number,
        outer: number,
        shadows: boolean
    ) => {
        const light = new Entity(name);
        world.addChild(light);
        light.setLocalPosition(...position);
        light.setLocalEulerAngles(...euler);
        light.addComponent('light', {
            type: 'spot',
            color,
            intensity,
            range,
            innerConeAngle: inner,
            outerConeAngle: outer,
            castShadows: shadows,
            shadowResolution: 1024,
            shadowBias: 0.05,
            normalOffsetBias: 0.04
        });
        return light;
    };
    spot('window-light-west', [2.0, 2.75, 0.55], [-64, 8, 0], new Color(0.76, 0.86, 0.72), 2.1, 9, 25, 48, !compact);
    if (!compact)
        spot('window-light-east', [5.9, 2.75, 0.55], [-66, -8, 0], new Color(0.72, 0.84, 0.7), 1.7, 8, 24, 44, true);
    spot('procedure-light', [4.0, 2.85, 10.55], [-88, 0, 0], new Color(0.75, 0.88, 0.82), 1.55, 5.2, 24, 42, !compact);

    // ---- Notice board --------------------------------------------------------------------------------
    const noticeBody = createStaticBody(world, NOTICE_BOARD);
    createBoxVisual(
        noticeBody,
        'notice-backing',
        [0, 0, 0],
        NOTICE_BOARD.size,
        solid('hospital-cork', [0.42, 0.3, 0.18], 0.05)
    );
    const notice = createTextSign(
        world,
        device,
        'maintenance-notice',
        [
            'FACILITIES NOTICE',
            'Mains failed after the storm.',
            'Restore SECURITY, then SERVICE DOOR.',
            'Do NOT restore WARD LIGHTS.'
        ],
        '#e7e0cc',
        1.26,
        0.78
    );
    world.addChild(notice);
    notice.setLocalPosition(NOTICE_BOARD.position[0], NOTICE_BOARD.position[1], NOTICE_BOARD.position[2] + 0.05);
    facePanel(notice, 0);
    (notice.render!.meshInstances[0]!.material as StandardMaterial).emissive = new Color(0.82, 0.8, 0.72);
    (notice.render!.meshInstances[0]!.material as StandardMaterial).update();

    // ---- Security desk screens -----------------------------------------------------------------------
    const footage = document.createElement('canvas');
    footage.width = 512;
    footage.height = 300;
    const footageContext = footage.getContext('2d')!;
    const screen = createCanvasPanel(world, device, 'security-footage', footage, 0.5, 0.29);
    const placeMonitor = (x: number, withFootage: boolean) => {
        const model = createModelInstance(assets.models.monitor, HOSPITAL_MODELS.monitor, `monitor-${x}`);
        world.addChild(model.root);
        model.root.setPosition(x, 0.76, 0.5);
        if (!withFootage) return;
        world.addChild(screen.panel);
        screen.panel.setPosition(x, 0.76 + 0.22, 0.58);
        facePanel(screen.panel, 0);
    };
    placeMonitor(20.0, true);
    placeMonitor(22.6, false);
    let footageClock = 0;
    let footageRedraw = 0;
    const redrawFootage = () => {
        drawFootage(footageContext, footage.width, footage.height, steady ? 2.4 : footageClock, power.isOn('security'));
        screen.redraw();
    };
    redrawFootage();

    // ---- Breaker panel -------------------------------------------------------------------------------
    createBoxVisual(
        world,
        'breaker-panel',
        [12, 1.5, 12.85],
        [1.9, 1.2, 0.08],
        solid('hospital-panel', [0.17, 0.19, 0.19], 0.45)
    );
    const indicatorMaterials = new Map<BreakerId, StandardMaterial>();
    const levers = new Map<BreakerId, Entity>();
    for (const { id, name, position } of BREAKER_SWITCHES) {
        const body = createStaticBody(world, {
            name,
            position: [position[0], position[1], position[2]],
            size: BREAKER_SWITCH_SIZE
        });
        createBoxVisual(body, `${name}-plate`, [0, 0, 0], BREAKER_SWITCH_SIZE, dark);
        const lever = createBoxVisual(
            body,
            `${name}-lever`,
            [0, 0, -0.08],
            [0.1, 0.28, 0.07],
            solid(`${name}-lever`, [0.75, 0.74, 0.7], 0.5)
        );
        levers.set(id, lever);
        const indicator = emissive(`${name}-indicator`, new Color(1, 0.18, 0.1), 1.6);
        indicatorMaterials.set(id, indicator);
        createBoxVisual(
            world,
            `${name}-indicator`,
            [position[0], position[1] + 0.4, 12.78],
            [0.16, 0.06, 0.05],
            indicator
        );
        const label = createTextSign(
            world,
            device,
            `${name}-label`,
            [BREAKER_LABELS[id].toUpperCase()],
            '#101514',
            0.42,
            0.14
        );
        world.addChild(label);
        label.setLocalPosition(position[0], position[1] - 0.34, 12.8);
        facePanel(label, 180);
    }
    const syncBreakers = (flash = 0) => {
        for (const [id, indicator] of indicatorMaterials) {
            const on = id !== 'lights' && power.isOn(id);
            indicator.emissive =
                id === 'lights'
                    ? new Color(1, 0.62 * flash, 0.05)
                    : on
                      ? new Color(0.2, 1, 0.45)
                      : new Color(1, 0.16, 0.1);
            indicator.emissiveIntensity = id === 'lights' ? 0.4 + flash * 2 : 1.6;
            indicator.update();
            levers.get(id)!.setLocalPosition(0, on ? 0.07 : -0.07, -0.08);
        }
    };
    syncBreakers();

    // ---- Service exit --------------------------------------------------------------------------------
    const doorBody = createStaticBody(world, SERVICE_DOOR);
    // The exterior is not part of this prototype. Keep the player supported inside while the end card opens.
    createStaticBody(world, SERVICE_EXIT_STOP);
    // The door retracts upward into a housing above the lintel, so its collider simply disappears when opened.
    const doorVisual = new Entity('service-door-visual');
    doorBody.addChild(doorVisual);
    createBoxVisual(
        doorVisual,
        'service-door-slab',
        [0, 0, 0],
        SERVICE_DOOR.size,
        solid('hospital-door', [0.22, 0.34, 0.3], 0.55)
    );
    createBoxVisual(
        doorVisual,
        'service-door-glass',
        [-0.075, 0.5, 0],
        [0.02, 0.7, 0.6],
        emissive('door-glass', new Color(0.5, 0.78, 0.7), 0.5)
    );
    const DOOR_TRAVEL = DOOR_CLEARANCE - 0.05;
    const reader = createBoxVisual(world, 'card-reader', [29.86, 1.2, 5.6], [0.06, 0.2, 0.12], dark);
    const readerLightMaterial = emissive('card-reader-light', new Color(1, 0.16, 0.1), 1.8);
    createBoxVisual(world, 'card-reader-light', [29.82, 1.28, 5.6], [0.02, 0.05, 0.05], readerLightMaterial);
    reader.render!.castShadows = false;
    const exitSign = createTextSign(world, device, 'exit-sign', ['EXIT'], '#0b6a3a', 0.9, 0.26);
    world.addChild(exitSign);
    exitSign.setLocalPosition(29.78, 2.85, 6.5);
    facePanel(exitSign, 270);
    const daylight = createCanvasPanel(
        world,
        device,
        'exit-daylight',
        (() => {
            const canvas = document.createElement('canvas');
            canvas.width = 256;
            canvas.height = 256;
            const context = canvas.getContext('2d')!;
            const sky = context.createLinearGradient(0, 0, 0, 256);
            sky.addColorStop(0, '#f2fff2');
            sky.addColorStop(1, '#bfe3b4');
            context.fillStyle = sky;
            context.fillRect(0, 0, 256, 256);
            return canvas;
        })(),
        1.2,
        2.6
    );
    world.addChild(daylight.panel);
    daylight.panel.setLocalPosition(30.4, 1.3, 6.5);
    facePanel(daylight.panel, 270);
    daylight.panel.enabled = false;
    let doorOpen = false;
    let doorProgress = 0;
    const openDoor = (immediate = false) => {
        if (doorOpen) return;
        doorOpen = true;
        doorBody.removeComponent('rigidbody');
        doorBody.removeComponent('collision');
        daylight.panel.enabled = true;
        exitLamp.base = 1.6;
        if (immediate) {
            doorProgress = 1;
            doorVisual.setLocalPosition(0, DOOR_TRAVEL, 0);
        }
    };
    const syncReader = () => {
        const keyed = inventory.state.items.some(({ id }) => id === SERVICE_KEYCARD.id);
        const ready = power.isOn('door');
        readerLightMaterial.emissive = ready
            ? keyed
                ? new Color(0.2, 1, 0.4)
                : new Color(1, 0.7, 0.1)
            : new Color(1, 0.16, 0.1);
        readerLightMaterial.update();
    };
    syncReader();
    if (quest.state.status === 'completed' || quest.snapshot.completedObjectiveIds.includes('exit')) openDoor(true);

    // ---- Interactions --------------------------------------------------------------------------------
    const discover = (clue: ClueDefinition, grant: () => void, event: string) => {
        const known = inventory.state.items.some(({ id }) => id === clue.id);
        grant();
        quest.handle({ type: 'interaction', targetId: event });
        showClue(clue, known);
    };
    let flash = 0;
    const flip = (id: BreakerId) => {
        const result = power.flip(id);
        if (result === 'overload') {
            interactions.say('The ward lights circuit hums, then trips. The notice said to leave it alone.');
            flash = 1;
        } else if (result === 'restored') {
            interactions.say(
                id === 'security'
                    ? 'Security circuit restored. Somewhere down the hall, a monitor hums awake.'
                    : 'Service door circuit restored. A reader clicks beside the east door.'
            );
            if (power.restored) quest.handle({ type: 'interaction', targetId: HOSPITAL_TARGETS.powerRestored });
        } else interactions.say(`${BREAKER_LABELS[id]} is already on.`);
        syncBreakers(flash);
        syncReader();
    };
    const breakerTarget = (id: BreakerId) => ({
        id: HOSPITAL_TARGETS[id === 'lights' ? 'breakerLights' : id === 'security' ? 'breakerSecurity' : 'breakerDoor'],
        label: `Breaker: ${BREAKER_LABELS[id]}`,
        entity: world.findByName(`breaker-${id}`) as Entity,
        radius: 2.1,
        action: { type: 'callback' as const, run: () => flip(id) }
    });
    const stationLabel = (name: string) => bodies.get(name)!;
    interactions.targets = [
        {
            id: HOSPITAL_TARGETS.bed,
            label: 'Check your wristband',
            entity: stationLabel('bed-017'),
            radius: 2.7,
            action: {
                type: 'callback',
                run: () => discover(WRISTBAND, () => inventory.acquire(WRISTBAND.id), HOSPITAL_TARGETS.bed)
            }
        },
        {
            id: HOSPITAL_TARGETS.file,
            label: 'Read the patient file',
            entity: stationLabel('ward-desk'),
            radius: 2.3,
            action: {
                type: 'callback',
                run: () => discover(PATIENT_FILE, () => inventory.acquire(PATIENT_FILE.id), HOSPITAL_TARGETS.file)
            }
        },
        {
            id: HOSPITAL_TARGETS.board,
            label: 'Read the facilities notice',
            entity: noticeBody,
            radius: 2.4,
            action: {
                type: 'callback',
                run: () => {
                    const known = inventory.acquire(MAINTENANCE_NOTE.id) === false;
                    interactions.say(
                        known
                            ? 'Restore SECURITY, then SERVICE DOOR. Leave WARD LIGHTS off.'
                            : 'You take the notice with you. The breaker panel is in the maintenance room.'
                    );
                }
            }
        },
        breakerTarget('lights'),
        breakerTarget('security'),
        breakerTarget('door'),
        {
            id: HOSPITAL_TARGETS.monitor,
            label: 'Security monitor',
            entity: stationLabel('security-desk'),
            radius: 2.3,
            action: {
                type: 'callback',
                run: () => {
                    if (!power.isOn('security')) {
                        interactions.say('The monitor is dark. The security circuit is off.');
                        return;
                    }
                    discover(
                        TRANSFER_RECORDING,
                        () => {
                            inventory.acquire(TRANSFER_RECORDING.id);
                            inventory.acquire(SERVICE_KEYCARD.id);
                            inventory.acquire(AUDIO_RECORDER.id);
                        },
                        HOSPITAL_TARGETS.monitor
                    );
                    syncReader();
                }
            }
        },
        {
            id: HOSPITAL_TARGETS.exit,
            label: 'Service exit',
            entity: doorBody,
            radius: 2.4,
            isAvailable: () => !doorOpen,
            action: {
                type: 'callback',
                run: () => {
                    if (!power.isOn('door')) {
                        interactions.say('The service door has no power.');
                    } else if (!inventory.state.items.some(({ id }) => id === SERVICE_KEYCARD.id)) {
                        interactions.say('The reader wants a service keycard. Security may have one.');
                    } else if (quest.state.remainingObjectives.some(({ id }) => id !== 'exit')) {
                        interactions.say(
                            'The reader is ready, but there is still evidence in this ward you have not found.'
                        );
                    } else {
                        openDoor();
                        quest.handle({ type: 'interaction', targetId: HOSPITAL_TARGETS.exit });
                        interactions.say('The reader chirps green. The door slides open.');
                    }
                }
            }
        }
    ];

    // ---- Per-frame animation -------------------------------------------------------------------------
    let elapsed = 0;
    let intercom = 0;
    const noise = (t: number, seed: number) =>
        0.5 + 0.5 * Math.sin(t * 7.3 + seed) * Math.sin(t * 13.1 + seed * 2.3) * Math.sin(t * 3.7 + seed * 0.7);
    return {
        get doorOpen() {
            return doorOpen;
        },
        syncPower: () => {
            syncBreakers(flash);
            syncReader();
            redrawFootage();
        },
        update: (dt: number) => {
            elapsed += dt;
            if (flash > 0) {
                flash = Math.max(0, flash - dt * 1.4);
                syncBreakers(flash);
            }
            const target = power.isOn('security') ? 1 : 0;
            securityGlow += (target - securityGlow) * Math.min(1, dt * 3);
            securityFixture.emissiveIntensity = 0.72 * securityGlow;
            securityFixture.update();
            for (const item of lamps) {
                let factor = 1;
                if (!steady && item.mode !== 'steady') {
                    const n = noise(elapsed, item.seed);
                    factor = item.mode === 'faulty' ? (n > 0.18 ? 1 : 0.2 + n) : n > 0.45 ? 0.95 : 0.1 + n * 0.8;
                }
                item.light.light!.intensity = item.base * factor * item.scale();
            }
            if (doorOpen && doorProgress < 1) {
                doorProgress = Math.min(1, doorProgress + dt / 1.4);
                const eased = doorProgress * doorProgress * (3 - 2 * doorProgress);
                doorVisual.setLocalPosition(0, DOOR_TRAVEL * eased, 0);
            }
            if (!steady) {
                vitalsClock += dt;
                vitalsRedraw += dt;
                if (vitalsRedraw > 0.16) {
                    vitalsRedraw = 0;
                    redrawVitals();
                }
            }
            if (!steady && power.isOn('security')) {
                footageClock += dt;
                footageRedraw += dt;
                if (footageRedraw > 0.12) {
                    footageRedraw = 0;
                    redrawFootage();
                }
            }
            // The intercom speaks twice, then stays quiet.
            if (intercom < INTERCOM_LINES.length && elapsed > 1.2 + intercom * 5.2) {
                interactions.say(INTERCOM_LINES[intercom]!);
                intercom++;
            }
        },
        openDoor
    };
};
