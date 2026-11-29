import { Color, Entity } from 'playcanvas';
import type { StandardMaterial } from 'playcanvas';

import { createBoxVisual, createMaterial } from '../../scenes/primitives';

/** Original geometric props; shared materials are owned by the hospital scene. */
export const createHospitalHorror = (root: Entity, x: number, z: number, compact: boolean, floor = 0) => {
    const materials: StandardMaterial[] = [];
    const mat = (name: string, r: number, g: number, b: number) => {
        const m = createMaterial(name, r, g, b);
        materials.push(m);
        return m;
    };
    root.once('destroy', () => materials.forEach((m) => m.destroy()));
    const blood = mat('old-blood', 0.19 + floor * 0.012, 0.012, 0.021),
        fresh = mat('blood-dark-red', 0.29, 0.025, 0.035);
    const sheet = mat('mortuary-sheet', 0.46, 0.49, 0.41),
        bone = mat('aged-bone', 0.63, 0.58, 0.39),
        hollow = mat('skull-sockets', 0.018, 0.014, 0.011);
    const wood = mat('coffin-walnut', 0.1, 0.048, 0.024),
        brass = mat('coffin-handles', 0.43, 0.25, 0.09);
    const orange = mat('jack-o-lantern', 0.55, 0.16, 0.025),
        flame = mat('pumpkin-candle', 0.98, 0.52, 0.1);
    flame.emissive = new Color(1, 0.34, 0.04);
    flame.emissiveIntensity = 2;
    flame.update();
    const ellipsoid = (
        name: string,
        at: [number, number, number],
        size: [number, number, number],
        material: StandardMaterial
    ) => {
        const e = new Entity(name);
        root.addChild(e);
        e.setLocalPosition(...at);
        e.setLocalScale(...size);
        e.addComponent('render', { type: 'sphere', material, castShadows: false });
        return e;
    };
    for (let i = 0; i < (compact ? 5 : 13); i++) {
        ellipsoid(
            `blood-pool-${x}-${i}`,
            [x + 5 + Math.sin(i * 9) * 1.7, 0.014, z + 21 + Math.cos(i * 4) * 1.8],
            [0.22 + (i % 3) * 0.22, 0.009, 0.18 + (i % 4) * 0.15],
            i % 3 ? blood : fresh
        );
    }
    ellipsoid(`covered-body-${x}`, [x + 5, 1.13, z + 21], [0.66, 0.32, 1.65], sheet);
    ellipsoid(`covered-head-${x}`, [x + 5, 1.18, z + 20.22], [0.33, 0.31, 0.4], sheet);
    createBoxVisual(root, 'blood-soaked-drape', [x + 5.27, 1.11, z + 21.25], [0.26, 0.04, 0.75], blood);
    createBoxVisual(root, 'toe-tag', [x + 5.05, 1.12, z + 21.92], [0.15, 0.025, 0.23], bone);
    createBoxVisual(root, 'coffin-base', [x + 16, 0.35, z + 21], [0.86, 0.6, 2.05], wood);
    const lid = createBoxVisual(root, 'coffin-lid', [x + 16.22, 0.79, z + 21], [1.02, 0.12, 2.2], wood);
    lid.setLocalEulerAngles(0, 0, -24);
    for (const side of [-1, 1])
        for (const depth of [-0.65, 0.65])
            createBoxVisual(
                root,
                'coffin-handle',
                [x + 16 + side * 0.47, 0.44, z + 21 + depth],
                [0.05, 0.08, 0.24],
                brass
            );
    const skull = (sx: number, sy: number, sz: number) => {
        ellipsoid('skull-cranium', [sx, sy, sz], [0.29, 0.34, 0.28], bone);
        ellipsoid('skull-eye-left', [sx - 0.065, sy + 0.015, sz + 0.119], [0.083, 0.098, 0.045], hollow);
        ellipsoid('skull-eye-right', [sx + 0.065, sy + 0.015, sz + 0.119], [0.083, 0.098, 0.045], hollow);
        ellipsoid('skull-nose', [sx, sy - 0.062, sz + 0.124], [0.045, 0.055, 0.025], hollow);
        for (let i = 0; i < 5; i++)
            createBoxVisual(
                root,
                'skull-tooth',
                [sx - 0.064 + i * 0.032, sy - 0.137, sz + 0.08],
                [0.025, 0.06, 0.07],
                bone
            );
    };
    skull(x + 16, 0.91, z + 20.4);
    for (const [sx, sy, sz] of [
        [26.8, 0.98, -11.5],
        [14, 0.93, -10],
        [2.1, 0.23, 13.9],
        [28.4, 0.23, -2]
    ])
        skull(x + sx, sy, z + sz);
    const pumpkins = [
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
        [21.3, 24.4]
    ];
    for (const [px, pz] of compact ? pumpkins.filter((_, i) => i % 2 === 0) : pumpkins) {
        ellipsoid('hospital-pumpkin', [x + px, 0.26, z + pz], [0.52, 0.46, 0.49], orange);
        createBoxVisual(root, 'pumpkin-stem', [x + px, 0.52, z + pz], [0.07, 0.14, 0.07], wood);
        for (const side of [-1, 1])
            createBoxVisual(
                root,
                'pumpkin-eye',
                [x + px + side * 0.1, 0.3, z + pz + 0.224],
                [0.09, 0.07, 0.025],
                flame
            );
        createBoxVisual(root, 'pumpkin-grin', [x + px, 0.17, z + pz + 0.23], [0.21, 0.045, 0.025], flame);
    }
    createBoxVisual(root, 'annex-coffin-base', [x + 26.8, 0.38, z - 11], [1.0, 0.72, 2.2], wood);
    createBoxVisual(root, 'annex-coffin-lid', [x + 26.8, 0.81, z - 11], [1.08, 0.12, 2.3], wood);
    createBoxVisual(root, 'coffin-cross-stem', [x + 26.8, 0.89, z - 10.9], [0.06, 0.02, 0.8], bone);
    createBoxVisual(root, 'coffin-cross-arm', [x + 26.8, 0.9, z - 11.1], [0.42, 0.02, 0.06], bone);
    ellipsoid('quarantine-shroud', [x + 3, 1.13, z - 11], [0.68, 0.34, 1.7], sheet);
    ellipsoid('quarantine-head', [x + 3, 1.18, z - 11.75], [0.34, 0.33, 0.4], sheet);
    const line = (
        name: string,
        ax: number,
        ay: number,
        bx: number,
        by: number,
        depth: number,
        thickness = 0.012,
        material = bone
    ) => {
        const e = createBoxVisual(
            root,
            name,
            [x + (ax + bx) / 2, (ay + by) / 2, z + depth],
            [Math.hypot(bx - ax, by - ay), thickness, thickness],
            material
        );
        e.setLocalEulerAngles(0, 0, (Math.atan2(by - ay, bx - ax) * 180) / Math.PI);
    };
    const web = mat('old-cobweb', 0.32, 0.35, 0.3);
    for (const [wx, wz, sign] of [
        [0.2, 10.15, 1],
        [29.8, -13.85, -1],
        [10.2, -13.85, 1],
        [20.2, 16.15, 1]
    ].slice(0, compact ? 2 : 4)) {
        for (let ray = 0; ray <= 5; ray++) {
            const angle = (ray * Math.PI) / 10;
            line(
                'cobweb-spoke',
                wx,
                3.38,
                wx + Math.cos(angle) * 1.7 * sign,
                3.38 - Math.sin(angle) * 1.7,
                wz,
                0.012,
                web
            );
        }
        for (const radius of [0.45, 0.9, 1.35])
            for (let ray = 0; ray < 5; ray++) {
                const a = (ray * Math.PI) / 10,
                    b = ((ray + 1) * Math.PI) / 10;
                line(
                    'cobweb-thread',
                    wx + Math.cos(a) * radius * sign,
                    3.38 - Math.sin(a) * radius,
                    wx + Math.cos(b) * radius * sign,
                    3.38 - Math.sin(b) * radius,
                    wz,
                    0.009,
                    web
                );
            }
    }
    for (const [bx, bz] of [
        [28.7, -13.8],
        [1.2, 16.15]
    ].slice(0, compact ? 1 : 2)) {
        skull(x + bx, 2.22, z + bz);
        line('skeleton-spine', bx, 2.04, bx, 1.35, bz, 0.045);
        line('skeleton-shoulders', bx - 0.26, 1.94, bx + 0.26, 1.94, bz, 0.045);
        for (const side of [-1, 1]) {
            line('skeleton-arm', bx + side * 0.25, 1.94, bx + side * 0.42, 1.45, bz, 0.05);
            line('skeleton-forearm', bx + side * 0.42, 1.45, bx + side * 0.3, 1.12, bz, 0.045);
            line('skeleton-leg', bx + side * 0.12, 1.35, bx + side * 0.21, 0.78, bz, 0.06);
            line('skeleton-shin', bx + side * 0.21, 0.78, bx + side * 0.16, 0.2, bz, 0.055);
            for (let rib = 0; rib < 4; rib++)
                line(
                    'skeleton-rib',
                    bx,
                    1.89 - rib * 0.11,
                    bx + side * (0.22 - rib * 0.025),
                    1.84 - rib * 0.11,
                    bz,
                    0.035
                );
        }
    }
    for (let i = 0; i < (compact ? 3 : 7); i++) {
        const hx = 2 + i * 3.8,
            hz = i % 2 ? -13.86 : 10.14;
        ellipsoid('bloody-handprint', [x + hx, 1.55, z + hz], [0.14, 0.2, 0.012], blood);
        for (let finger = 0; finger < 4; finger++)
            createBoxVisual(
                root,
                'blood-finger-streak',
                [x + hx - 0.05 + finger * 0.032, 1.7, z + hz],
                [0.02, 0.22 - Math.abs(1.5 - finger) * 0.04, 0.013],
                blood
            );
    }
    for (const [cx, cz] of [
        [22, -12.8],
        [24, -12.8],
        [17, 24.5],
        [1, 17.5]
    ]) {
        createBoxVisual(root, 'memorial-candle', [x + cx, 0.17, z + cz], [0.09, 0.32, 0.09], bone);
        ellipsoid('candle-flame', [x + cx, 0.37, z + cz], [0.045, 0.1, 0.045], flame);
    }
    if (floor === 1) {
        const tape = mat('quarantine-tape', 0.52, 0.43, 0.08);
        for (let i = 0; i < 5; i++) line('quarantine-seal', 11 + i * 1.4, 1.3, 12.1 + i * 1.4, 2.5, 15.87, 0.065, tape);
    } else if (floor === 2) {
        for (let i = 0; i < 3; i++)
            createBoxVisual(
                root,
                'cardiology-trailing-cable',
                [x + 15, 0.025, z + 13.5 + i * 0.1],
                [26, 0.018, 0.025],
                i % 2 ? blood : hollow
            );
    } else if (floor === 3) {
        for (let i = 0; i < (compact ? 10 : 28); i++) {
            const paper = createBoxVisual(
                root,
                'archive-scattered-record',
                [x + 10.8 + (i % 8), 0.018, z + 11 + (i % 4) * 0.65],
                [0.22, 0.009, 0.32],
                bone
            );
            paper.setLocalEulerAngles(0, i * 37, 0);
        }
    } else if (floor === 4) {
        for (let i = 0; i < (compact ? 7 : 15); i++) {
            const cx = x + 1 + i * 1.8;
            createBoxVisual(root, 'final-vigil-candle', [cx, 0.19, z + 25.4], [0.1, 0.36, 0.1], bone);
            ellipsoid('final-vigil-flame', [cx, 0.41, z + 25.4], [0.05, 0.12, 0.05], flame);
        }
    }
};
