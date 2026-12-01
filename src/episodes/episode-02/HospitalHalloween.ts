import { Color, Entity } from 'playcanvas';
import type { AppBase, StandardMaterial } from 'playcanvas';

import { createBoxVisual, createMaterial } from '../../scenes/primitives';

/** Static, scene-owned seasonal dressing. It deliberately adds no collision or gameplay objects. */
export const createHospitalHalloween = (app: AppBase, root: Entity, x: number, compact: boolean, floor: number) => {
    const dressing = new Entity(`hospital-halloween-${x}-${floor}`);
    root.addChild(dressing);
    const materials: StandardMaterial[] = [];
    const make = (name: string, rgb: readonly [number, number, number], glow = 0) => {
        const material = createMaterial(name, ...rgb);
        if (glow) {
            material.emissive = new Color(...rgb);
            material.emissiveIntensity = glow;
            material.update();
        }
        materials.push(material);
        return material;
    };
    const pumpkin = make('ward-pumpkin-ceramic', [0.48, 0.13, 0.018]);
    const glow = make('ward-pumpkin-glow', [0.92, 0.31, 0.045], 1.25);
    const purple = make('ward-halloween-violet', [0.19, 0.09, 0.25]);
    const black = make('ward-halloween-ink', [0.035, 0.045, 0.04]);
    const copper = make('ward-halloween-copper', [0.48, 0.22, 0.065]);
    const bone = make('ward-halloween-bone', [0.67, 0.61, 0.43]);
    const box = (
        name: string,
        at: [number, number, number],
        size: [number, number, number],
        material: StandardMaterial
    ) => createBoxVisual(dressing, name, at, size, material);

    const positions: readonly [number, number][] = [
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
        [12.4, -12.2],
        [13.9, -12.2],
        [16.1, -12.2],
        [17.6, -12.2],
        [20.4, -12.2],
        [21.9, -12.2]
    ];
    const count = compact ? 12 : positions.length;
    for (let i = 0; i < count; i++) {
        const [px, pz] = positions[i];
        const size = i % 4 === 0 ? 0.62 : 0.44;
        const at: [number, number, number] = [x + px, size * 0.49, pz];
        const body = new Entity(`halloween-pumpkin-${i}`);
        dressing.addChild(body);
        body.setLocalPosition(...at);
        body.setLocalScale(size, size * 0.82, size * 0.9);
        body.addComponent('render', { type: 'sphere', material: pumpkin, castShadows: false });
        box('pumpkin-stem', [at[0], size * 0.91, pz], [0.07, 0.13, 0.07], copper);
        const front = pz > 20 ? -1 : 1;
        for (const side of [-1, 1])
            box(
                'pumpkin-eye',
                [at[0] + side * size * 0.17, size * 0.57, pz + front * size * 0.38],
                [0.075, 0.095, 0.025],
                glow
            );
        box('pumpkin-grin', [at[0], size * 0.34, pz + front * size * 0.4], [0.19, 0.045, 0.025], glow);
    }

    const bats = compact ? 6 : 12;
    for (let i = 0; i < bats; i++) {
        const bx = x + 1.5 + (i % 6) * 5.3;
        const bz = i < 6 ? 5.1 : -5.7;
        const y = 3.18 - (i % 3) * 0.08;
        box('hanging-bat-body', [bx, y, bz], [0.32, 0.07, 0.055], black);
        for (const side of [-1, 1]) {
            const wing = box('hanging-bat-wing', [bx + side * 0.2, y - 0.035, bz], [0.28, 0.045, 0.055], purple);
            wing.setLocalEulerAngles(0, 0, side * -22);
        }
    }

    // A high, loose bunting line dresses the main aisle while keeping signs and walk space clear.
    for (const lineZ of [7.5, 13])
        for (let i = 0; i < 9; i++) {
            const px = x + 2.1 + i * 3.2;
            const flag = box(
                'halloween-bunting-flag',
                [px, 3.13 - (i % 2) * 0.08, lineZ],
                [0.72, 0.43, 0.035],
                i % 2 ? purple : copper
            );
            flag.setLocalEulerAngles(0, 0, (i % 2 ? 1 : -1) * 13);
            box('halloween-bunting-tassel', [px, 2.88 - (i % 2) * 0.08, lineZ], [0.045, 0.12, 0.04], bone);
        }

    // Small web fans and extra candle clusters make every streamed floor read as seasonal.
    for (const [wx, wz, direction] of [
        [0.55, 8.8, 1],
        [29.45, 18.4, -1],
        [0.55, -13.1, 1],
        [29.45, -13.1, -1]
    ] as const) {
        if (compact && wx > 1) continue;
        for (let ray = 0; ray < 5; ray++) {
            const angle = (ray * Math.PI) / 8;
            const dx = Math.cos(angle) * 1.05 * direction;
            const dy = Math.sin(angle) * 0.82;
            const thread = box(
                'halloween-web-spoke',
                [x + wx + dx / 2, 3.25 - dy / 2, wz],
                [Math.hypot(dx, dy), 0.012, 0.012],
                bone
            );
            thread.setLocalEulerAngles(0, 0, (Math.atan2(dy, dx) * 180) / Math.PI);
        }
    }
    for (const [cx, cz] of [
        [11.2, 1.35],
        [18.8, 1.35],
        [11.2, 24.35],
        [18.8, 24.35],
        [11, -12.5],
        [19, -12.5]
    ]) {
        if (compact && cx > 12) continue;
        box('halloween-candle', [x + cx, 0.23, cz], [0.08, 0.38, 0.08], bone);
        box('halloween-candle-flame', [x + cx, 0.45, cz], [0.045, 0.1, 0.045], glow);
    }

    const group = app.batcher!.addGroup(`hospital-halloween-${x}-${floor}`, false, 36);
    dressing.once('destroy', () => {
        app.batcher?.removeGroup(group.id);
        materials.forEach((material) => material.destroy());
    });
    dressing.findComponents('render').forEach((render) => (render.batchGroupId = group.id));
};
