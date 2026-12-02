import { Color, Entity } from 'playcanvas';
import type { AppBase } from 'playcanvas';

import type { HospitalAssets } from '../../core/HospitalAssets';
import { HOSPITAL_MODELS } from '../../data/hospitalModels';
import type { HospitalModelId } from '../../data/hospitalModels';
import { createCanvasPanel } from '../../scenes/createCanvasPanel';
import { createModelInstance } from '../../scenes/createModelInstance';
import { createTextSign } from '../../scenes/createTextSign';
import { createBoxVisual, createMaterial, createStaticBody, createStaticBox } from '../../scenes/primitives';

import { drawWindow, drawVitals, drawFootage } from './HospitalDisplays';
import { HOSPITAL_FLOORS, floorTagLines, hospitalFloorNumber } from './hospitalFloors';
import { createHospitalHalloween } from './HospitalHalloween';
import { createHospitalHorror } from './HospitalHorror';
import {
    PAIR_EXPLORATION,
    PAIR_ROOMS,
    PAIR_BARRIERS,
    PAIR_EXIT,
    PAIR_GATES,
    PAIR_MACHINES,
    PAIR_PROPS,
    PAIR_WALLS,
    ROLES,
    wingOffset,
    stationPoint
} from './pairLayout';
import type { WardRole } from './pairLayout';

export const createPairedHospitalWard = (
    root: Entity,
    app: AppBase,
    hospitalAssets: HospitalAssets,
    role: WardRole,
    compact: boolean,
    floorIndex = 0,
    floorCount: number = HOSPITAL_FLOORS.length
) => {
    const floorNumber = hospitalFloorNumber(floorIndex, floorCount);
    const materials: ReturnType<typeof createMaterial>[] = [];
    root.once('destroy', () => materials.forEach((m) => m.destroy()));
    const mat = (name: string, rgb: readonly [number, number, number], emissive = 0) => {
        const m = createMaterial(name, ...rgb);
        m.useMetalness = true;
        m.gloss = 0.24;
        if (emissive) {
            m.emissive = new Color(...rgb);
            m.emissiveIntensity = emissive;
        }
        m.update();
        materials.push(m);
        return m;
    };
    const wall = mat('hospital-chalk', HOSPITAL_FLOORS[floorIndex].tint);
    wall.diffuseMap = hospitalAssets.textures.wall.diff!;
    wall.normalMap = hospitalAssets.textures.wall.nor_gl!;
    wall.diffuseMapTiling.set(3, 1);
    wall.update();
    const floor = mat('hospital-linoleum', [0.43, 0.45, 0.35]);
    floor.diffuseMap = hospitalAssets.textures.floor.diff!;
    floor.diffuseMapTiling.set(12, 10);
    floor.update();
    const pine = mat('hospital-pine', [0.09, 0.19, 0.14]),
        metal = mat('hospital-metal', [0.16, 0.21, 0.18]);
    const amber = mat('conduit-amber', [0.7, 0.34, 0.07], 0.9),
        green = mat('surge-green', [0.15, 0.75, 0.5], 1.1);
    for (const [name, x, z, w, d] of [
        ['west-ward', 15, 13, 30, 26],
        ['east-ward', 81, 13, 30, 26],
        ['west-annex', 15, -7, 30, 14],
        ['east-annex', 81, -7, 30, 14],
        ['conduit-west', 33, 12, 6, 4],
        ['conduit-east', 63, 12, 6, 4],
        ['surge-chamber', 48, 16, 24, 24]
    ] as const) {
        createStaticBox(root, { name: `${name}-floor`, position: [x, -0.1, z], size: [w, 0.2, d] }, floor);
        createStaticBox(root, { name: `${name}-ceiling`, position: [x, 3.65, z], size: [w, 0.2, d] }, wall);
    }
    for (const w of PAIR_WALLS) {
        createStaticBox(root, w, wall);
        if (w.position[1] > 2) continue;
        createBoxVisual(
            root,
            `${w.name}-dado`,
            [w.position[0], Math.min(0.65, w.size[1] / 2), w.position[2]],
            [w.size[0] + 0.015, Math.min(1.28, w.size[1]), w.size[2] + 0.015],
            pine
        );
        createBoxVisual(
            root,
            `${w.name}-rail`,
            [w.position[0], 1.38, w.position[2]],
            [w.size[0] + 0.04, 0.055, w.size[2] + 0.04],
            metal
        );
    }
    const gates = new Map(ROLES.map((r) => [r, createStaticBox(root, PAIR_GATES[r], metal)]));
    for (const barrier of PAIR_BARRIERS) createStaticBody(root, barrier);
    const exit = createStaticBox(root, PAIR_EXIT, metal);
    createStaticBody(root, { name: 'hospital-chapter-boundary', position: [47, 1.75, 28.2], size: [3, 3.5, 0.2] });
    const model = (id: HospitalModelId, name: string, x: number, z: number, y = 0, yaw = 0) => {
        const m = createModelInstance(hospitalAssets.models[id], HOSPITAL_MODELS[id], name);
        root.addChild(m.root);
        m.root.setPosition(x, y, z);
        m.root.setEulerAngles(0, yaw, 0);
        return m.root;
    };
    for (const p of PAIR_PROPS) createStaticBody(root, p);
    const lamps: { entity: Entity; base: number; fixture: ReturnType<typeof createMaterial> }[] = [];
    const displays: { draw: (time: number, powered: boolean) => void }[] = [];
    let displayTime = -1;
    const lamp = (name: string, x: number, z: number, color: Color, intensity: number, shadow = false) => {
        const e = new Entity(name);
        root.addChild(e);
        e.setPosition(x, 3.18, z);
        e.addComponent('light', {
            type: 'spot',
            color,
            intensity,
            range: 13,
            innerConeAngle: 28,
            outerConeAngle: 68,
            castShadows: shadow,
            shadowResolution: 1024,
            shadowBias: 0.22,
            normalOffsetBias: 0.08
        });
        const fixture = mat(`${name}-tube-${x}-${z}`, [0.7, 0.62, 0.35], 0.9);
        createBoxVisual(root, `${name}-fixture`, [x, 3.46, z], [1.2, 0.07, 0.24], fixture);
        lamps.push({ entity: e, base: intensity, fixture });
        return e;
    };
    const sign = (name: string, text: readonly string[], x: number, z: number, width = 2, y = 2.4) => {
        const e = createTextSign(root, app.graphicsDevice, name, text, '#10231e', width, width / 3);
        root.addChild(e);
        e.setPosition(x, y, z);
        return e;
    };
    const windowCanvas = document.createElement('canvas');
    windowCanvas.width = 512;
    windowCanvas.height = 220;
    drawWindow(windowCanvas);
    for (const r of ROLES) {
        const o = wingOffset(r);
        model('wardBedRaised', `recovery-bed-${r}`, o + 4, 2.1);
        model('ivStand', `iv-${r}`, o + 2.8, 1.8);
        model('patientMonitor', `vitals-${r}`, o + 5.4, 1.8);
        model('privacyCurtain', `privacy-${r}`, o + 7.4, 3.0);
        model('bedsideTable', `cabinet-${r}`, o + 6.2, 1.1);
        model('tableLamp', `bed-lamp-${r}`, o + 6.2, 1.1, 0.62);
        createBoxVisual(
            root,
            'uneven-blue-blanket',
            [o + 4.05, 0.83, 2.45],
            [0.83, 0.055, 1.3],
            mat(`blanket-${r}`, [0.13, 0.25, 0.27])
        );
        model('desk', `file-desk-${r}`, o + 15, 2);
        model('fileCabinet', `records-${r}`, o + 18.8, 3);
        model('deskChair', `desk-chair-${r}`, o + 16, 3.4, 0, 170);
        model('desk', `security-desk-${r}`, o + 24, 2);
        model('monitor', `security-monitor-${r}`, o + 24, 2, 0.76);
        model('operatingTable', `operating-table-${r}`, o + 5, 21);
        model('instrumentTrolley', `bloody-trolley-${r}`, o + 7.5, 22);
        model('anaesthesiaMachine', `anaesthesia-${r}`, o + 2.5, 22);
        const surgical = model('surgicalLamp', `surgical-lamp-${r}`, o + 5, 21, 3.35);
        surgical.setEulerAngles(180, 10, 0);
        model('wheelchair', `abandoned-chair-${r}`, o + 11, 24, 0, -35);
        const phoneMaterial = mat(`phone-bakelite-${r}`, [0.16, 0.075, 0.055]);
        createBoxVisual(root, `ward-phone-${r}`, [o + 10.8, 1.52, 10.22], [0.3, 0.54, 0.17], phoneMaterial);
        createBoxVisual(root, `phone-receiver-${r}`, [o + 10.61, 1.55, 10.35], [0.12, 0.42, 0.12], metal);
        for (let i = 0; i < 9; i++)
            createBoxVisual(
                root,
                `phone-key-${r}-${i}`,
                [o + 10.75 + (i % 3) * 0.055, 1.6 - Math.floor(i / 3) * 0.07, 10.32],
                [0.03, 0.04, 0.02],
                amber
            );
        createBoxVisual(root, `phone-cord-${r}`, [o + 10.62, 1.12, 10.34], [0.025, 0.45, 0.025], phoneMaterial);
        sign(`phone-extension-${r}`, ['PAIR CIRCUIT', `EXTENSION ${r}`], o + 10.8, 10.2, 0.7, 2.05);
        model('wardBed', `quarantine-bed-${r}`, o + 3, -11);
        model('bed', `abandoned-cot-${r}`, o + 7.5, -8.5);
        model('instrumentTrolley', `annex-trolley-${r}`, o + 7.8, -11);
        model('fileCabinet', `archive-cabinet-${r}`, o + 18.2, -12.5);
        model('desk', `archive-desk-${r}`, o + 14, -10);
        model('firstAid', `first-aid-${r}`, o + 14, -10, 0.77);
        model('theatreColumn', `procedure-column-${r}`, o + 8.8, 23);
        model('bin', `clinical-waste-${r}`, o + 28.7, 24.5);
        model('plant', `dead-planter-${r}`, o + 1, -2);
        model('waitingChair', `waiting-chair-${r}`, o + 12, -12.5);
        model('sideTable', `waiting-table-${r}`, o + 12, -10.5);
        for (const room of PAIR_EXPLORATION) {
            sign(
                `annex-sign-${r}-${room.id}`,
                [
                    `${r === '017' ? 'L' : 'R'}${floorNumber}${String(PAIR_EXPLORATION.indexOf(room) + 7).padStart(2, '0')} - ${room.label}`,
                    HOSPITAL_FLOORS[floorIndex].department
                ],
                o + room.x,
                -13.82,
                2.1,
                2.4
            );
            lamp(`annex-light-${r}-${room.id}`, o + room.x, -9, new Color(0.65, 0.72, 0.48), 1.15);
        }
        for (const x of [7.5, 21.5]) lamp(`annex-hall-light-${r}-${x}`, o + x, -2, new Color(0.6, 0.69, 0.5), 1.1);
        const display = (name: string, x: number, y: number, z: number, footage: boolean) => {
            const canvas = document.createElement('canvas');
            canvas.width = 384;
            canvas.height = 220;
            const context = canvas.getContext('2d')!;
            const panel = createCanvasPanel(
                root,
                app.graphicsDevice,
                name,
                canvas,
                footage ? 0.65 : 0.38,
                footage ? 0.38 : 0.23
            );
            root.addChild(panel.panel);
            panel.panel.setPosition(x, y, z);
            const draw = (time: number, powered: boolean) => {
                if (footage) drawFootage(context, 384, 220, time, powered && r === role);
                else drawVitals(context, 384, 220, time);
                panel.redraw();
            };
            draw(0, false);
            displays.push({ draw });
        };
        display(`live-vitals-${r}`, o + 5.4, 1.28, 2.04, false);
        display(`camera-feed-${r}`, o + 24, 1.08, 2.2, true);
        createHospitalHorror(root, o, 0, compact, floorIndex);
        createHospitalHalloween(app, root, o, compact, floorIndex);
        for (const [i, room] of PAIR_ROOMS.slice(0, 6).entries())
            sign(
                `room-number-${r}-${i}`,
                [`${r === '017' ? 'L' : 'R'}${floorNumber}${String(i + 1).padStart(2, '0')}`, room.label],
                o + room.x,
                room.z < 10 ? 0.14 : 25.85,
                1.2,
                2.95
            );
        sign('ward-label', [`SOUTH WARD · ${r}`, 'KIROWEEN MEDICAL RESEARCH'], o + 5.2, 0.14, 2.0, 1.7);
        sign('records-label', ['RESTRICTED RECORDS', 'CABINET AUTHORIZATION REQUIRED'], o + 15, 0.14, 3.3);
        sign('security-label', ['SECURITY · CAMERA 04', 'TRANSFER AUTHORIZATION'], o + 24, 0.14, 3);
        sign('theatre-label', ['PROCEDURE 04', 'NO VITAL SIGNS · DO NOT DISTURB'], o + 5, 16.14, 3, 2.5);
        sign(
            'mortuary-label',
            ['MORTUARY · SEALED', 'DO NOT OPEN FROM THIS SIDE'],
            o + 15,
            15.86,
            3,
            2.5
        ).setEulerAngles(90, 180, 0);
        const tags = stationPoint(r, 'tags', floorIndex);
        sign(`tag-order-${r}`, floorTagLines(r, floorIndex, floorCount), tags[0], tags[2] - 0.55, 2.4, 1.1);
        for (const action of ['file', 'recording'] as const) {
            const point = stationPoint(r, action, floorIndex);
            sign(
                `${action}-location-${r}`,
                [
                    action === 'file' ? 'RESTRICTED FLOOR FILE' : 'CAMERA TRANSFER RECORD',
                    `FLOOR ${floorNumber} - ${HOSPITAL_FLOORS[floorIndex].department}`
                ],
                point[0],
                point[2] - 0.6,
                1.6,
                1.8
            );
        }
        for (let step = 0; step < 7; step++)
            createBoxVisual(
                root,
                `sealed-stair-${r}-${step}`,
                [o + 20, 0.1 + step * 0.1, -1.7 - step * 0.22],
                [1.3, 0.2 + step * 0.2, 0.24],
                metal
            );
        if (floorIndex < floorCount - 1) {
            sign(
                `stairs-label-${r}`,
                [
                    `DESCEND ${r === '017' ? 'LEFT' : 'RIGHT'} - FLOOR ${floorNumber - 1}`,
                    'FLOOR AUTHORIZATION REQUIRED'
                ],
                o + 20,
                -3.8,
                1.7,
                2.7
            );
        } else
            sign(
                `ground-floor-label-${r}`,
                ['GROUND FLOOR', 'FIND YOUR PARTNER - DUAL CIRCUIT'],
                o + 20,
                -3.8,
                1.7,
                2.7
            );
        sign(
            'fuse-ratings',
            ['ISOLATE WARD LIGHTS · LOW → HIGH', 'YOUR LOAD REGISTER IS IN THE OPPOSITE WARD'],
            o + 24,
            25.85,
            4,
            1.5
        ).setEulerAngles(90, 180, 0);
        createBoxVisual(root, `fuse-panel-${r}`, [o + 24, 1.35, 24], [1.8, 1.6, 0.3], metal);
        for (let i = 0; i < 3; i++)
            createBoxVisual(root, 'fuse-lever', [o + 23.5 + i * 0.5, 1.35, 23.78], [0.15, 0.35, 0.15], amber);
        for (const x of [3, 7]) {
            const window = createCanvasPanel(
                root,
                app.graphicsDevice,
                `leaf-window-${r}-${x}`,
                windowCanvas,
                1.5,
                0.72
            );
            root.addChild(window.panel);
            window.panel.setPosition(o + x, 2.65, 0.13);
            for (let i = 0; i < 4; i++)
                createBoxVisual(root, 'window-bars', [o + x - 0.55 + i * 0.36, 2.65, 0.18], [0.025, 0.74, 0.07], metal);
        }
        lamp('recovery-window-light', o + 5, 3, new Color(0.65, 0.83, 0.71), 2.5, !compact && r === role);
        lamp('procedure-lamp', o + 5, 21, new Color(0.58, 0.8, 0.74), 2, !compact && r === role);
        for (const x of [4, 13, 23]) lamp(`corridor-lamp-${r}-${x}`, o + x, 12.6, new Color(0.72, 0.71, 0.46), 1.25);
        for (const [x, z] of [
            [15, 4],
            [24, 4],
            [24, 21],
            [16, 22]
        ])
            lamp('room-fill', o + x, z, new Color(0.45, 0.65, 0.53), 1.2);
        for (let i = 0; i < (compact ? 10 : 26); i++) {
            createBoxVisual(
                root,
                'wall-damp-streak',
                [o + 1 + i * 1.05, 2.1 + Math.sin(i) * 0.3, 10.13],
                [0.12 + (i % 3) * 0.13, 0.25 + (i % 5) * 0.13, 0.02],
                metal
            );
        }
        for (let i = 0; i < 3; i++)
            createBoxVisual(
                root,
                `ceiling-service-pipe-${r}-${i}`,
                [o + 15, 3.27, 11 + i * 0.65],
                [29, 0.045, 0.045],
                metal
            );
        for (let i = 0; i < 6; i++)
            createBoxVisual(
                root,
                `mortuary-window-bar-${r}-${i}`,
                [o + 10.4 + i * 1.8, 1.83, 16],
                [0.035, 1.75, 0.045],
                metal
            );
    }
    for (const machine of PAIR_MACHINES) {
        const x = machine.position[0],
            z = machine.position[2] + 1.7;
        createStaticBox(root, machine, metal);
        createBoxVisual(root, 'surge-contact', [x, 1.34, z - 1.7], [0.7, 0.06, 0.4], green);
        sign('two-person-sign', ['DUAL CONTACT · SIX SECONDS', 'ONE OPERATOR AT EACH STATION'], x, z - 2, 3, 2.2);
        lamp('surge-room-light', x, z, new Color(0.64, 0.38, 0.18), 2.5);
    }
    for (const x of [32, 35, 38, 42, 46, 50, 54, 58, 62, 65])
        createBoxVisual(root, 'amber-conduit', [x, 0.035, 12.2], [2.6, 0.025, 0.07], amber);
    sign('exit-label', ['SERVICE EXIT', 'TWO PATIENTS · ONE WAY OUT'], 47, 27.8, 3.5, 2.5).setEulerAngles(90, 180, 0);

    const updateDisplays = (time: number, steady: boolean, powered: boolean) => {
        const tick = Math.floor(time * (compact ? 4 : 8));
        if (tick === displayTime) return;
        displayTime = tick;
        for (const display of displays) display.draw(steady ? 0 : time, powered);
    };
    return { gates, exit, lamps, updateDisplays };
};
