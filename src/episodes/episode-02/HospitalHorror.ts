import { Color, Entity } from 'playcanvas';
import type { StandardMaterial } from 'playcanvas';

import { createBoxVisual, createMaterial } from '../../scenes/primitives';

/** Original geometric props; shared materials are owned by the hospital scene. */
export const createHospitalHorror = (root: Entity, x: number, z: number, compact: boolean) => {
    const materials: StandardMaterial[] = [];
    const mat = (name: string, r: number, g: number, b: number) => {
        const m = createMaterial(name, r, g, b);
        materials.push(m);
        return m;
    };
    root.once('destroy', () => materials.forEach((m) => m.destroy()));
    const blood = mat('old-blood', 0.19, 0.012, 0.021),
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
    const sx = x + 16,
        sy = 0.91,
        sz = z + 20.4;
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
    for (const [px, pz] of [
        [24, 18],
        [16, 24],
        [1.1, 12.2]
    ]) {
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
};
