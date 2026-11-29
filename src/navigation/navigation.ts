import type { BoxDefinition } from '../data/foundation.ts';

export type MapPoint = readonly [number, number];
export type MapRect = { readonly x: number; readonly z: number; readonly width: number; readonly depth: number };
export type NavigationMapDefinition = {
    readonly id?: string;
    readonly bounds: { readonly x: readonly [number, number]; readonly z: readonly [number, number] };
    readonly walls: readonly MapRect[];
    readonly rooms: readonly { readonly label: string; readonly x: number; readonly z: number }[];
    readonly water?: readonly MapRect[];
    readonly roads?: readonly MapRect[];
};
export type NavigationHint = {
    readonly label: string;
    readonly distance: number;
    readonly map?: {
        readonly definition: NavigationMapDefinition;
        readonly player: MapPoint;
        readonly heading?: number;
        readonly target: MapPoint | null;
        readonly route?: readonly MapPoint[];
        readonly blocked?: string;
    };
};

export const floorRects = (solids: readonly BoxDefinition[]): MapRect[] =>
    solids
        .filter(({ position, size }) => position[1] - size[1] / 2 < 1.6 && position[1] + size[1] / 2 > 0.15)
        .map(({ position, size, yaw = 0 }) => {
            const r = (yaw * Math.PI) / 180;
            return {
                x: position[0],
                z: position[2],
                width: Math.abs(Math.cos(r)) * size[0] + Math.abs(Math.sin(r)) * size[2],
                depth: Math.abs(Math.sin(r)) * size[0] + Math.abs(Math.cos(r)) * size[2]
            };
        });

/** Routes use a clearance grid and sampled edges; an unavailable path is never drawn through a solid. */
export class MapRouter {
    private readonly definition: NavigationMapDefinition;
    private readonly step: number;
    private readonly clear: (p: MapPoint) => boolean;
    private readonly cells = new Map<string, boolean>();
    private readonly clearSegment?: (a: MapPoint, b: MapPoint) => boolean;

    constructor(
        definition: NavigationMapDefinition,
        step = 0.5,
        canStand?: (p: MapPoint) => boolean,
        clearSegment?: (a: MapPoint, b: MapPoint) => boolean
    ) {
        this.definition = definition;
        this.step = step;
        this.clearSegment = clearSegment;
        this.clear =
            canStand ??
            (([x, z]) =>
                !definition.walls.some(
                    (r) => Math.abs(x - r.x) < r.width / 2 + 0.43 && Math.abs(z - r.z) < r.depth / 2 + 0.43
                ));
    }

    segment(a: MapPoint, b: MapPoint) {
        if (this.clearSegment) return this.clearSegment(a, b);
        const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.2));
        for (let i = 0; i <= steps; i++)
            if (!this.clear([a[0] + ((b[0] - a[0]) * i) / steps, a[1] + ((b[1] - a[1]) * i) / steps])) return false;
        return true;
    }

    route(from: MapPoint, target: MapPoint, radius = 1.5): MapPoint[] {
        const { bounds } = this.definition;
        const point = (x: number, z: number): MapPoint => [bounds.x[0] + x * this.step, bounds.z[0] + z * this.step];
        const cell = (p: MapPoint) => [
            Math.round((p[0] - bounds.x[0]) / this.step),
            Math.round((p[1] - bounds.z[0]) / this.step)
        ];
        const [sx, sz] = cell(from);
        const key = (x: number, z: number) => `${x},${z}`;
        const valid = (x: number, z: number) => {
            const k = key(x, z);
            if (!this.cells.has(k)) {
                const p = point(x, z);
                this.cells.set(
                    k,
                    p[0] > bounds.x[0] &&
                        p[0] < bounds.x[1] &&
                        p[1] > bounds.z[0] &&
                        p[1] < bounds.z[1] &&
                        this.clear(p)
                );
            }
            return this.cells.get(k)!;
        };
        if (Math.hypot(from[0] - target[0], from[1] - target[1]) <= radius) return [from];
        const queue: [number, number][] = [];
        const parents = new Map<string, string | null>();
        for (let dx = -1; dx <= 1; dx++)
            for (let dz = -1; dz <= 1; dz++) {
                if (!valid(sx + dx, sz + dz) || !this.segment(from, point(sx + dx, sz + dz))) continue;
                const k = key(sx + dx, sz + dz);
                parents.set(k, null);
                queue.push([sx + dx, sz + dz]);
            }
        for (let head = 0; head < queue.length && head < 65000; head++) {
            const [x, z] = queue[head];
            const p = point(x, z);
            if (Math.hypot(p[0] - target[0], p[1] - target[1]) <= radius) {
                const result: MapPoint[] = [p];
                let parent = parents.get(key(x, z));
                while (parent) {
                    const [px, pz] = parent.split(',').map(Number);
                    result.push(point(px, pz));
                    parent = parents.get(parent);
                }
                result.push(from);
                result.reverse();
                const smooth = [result[0]];
                for (let i = 1; i < result.length - 1; i++)
                    if (!this.segment(smooth[smooth.length - 1], result[i + 1])) smooth.push(result[i]);
                smooth.push(p);
                return smooth;
            }
            for (const [dx, dz] of [
                [1, 0],
                [-1, 0],
                [0, 1],
                [0, -1]
            ]) {
                const nx = x + dx,
                    nz = z + dz,
                    k = key(nx, nz);
                if (parents.has(k) || !valid(nx, nz) || !this.segment(p, point(nx, nz))) continue;
                parents.set(k, key(x, z));
                queue.push([nx, nz]);
            }
        }
        return [];
    }
}

export const routeDistance = (route: readonly MapPoint[]) =>
    Math.round(route.slice(1).reduce((d, p, i) => d + Math.hypot(p[0] - route[i][0], p[1] - route[i][1]), 0));
