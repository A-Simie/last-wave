import assert from 'node:assert/strict';
import { test } from 'node:test';

import { MapRouter } from '../src/navigation/navigation.ts';

const definition = (walls = []) => ({
    bounds: { x: [0, 24], z: [0, 24] },
    walls,
    rooms: []
});
const verifyRoute = (router, route, from, target, radius) => {
    assert.ok(route.length > 1, 'A reachable target needs a route');
    assert.deepEqual(route[0], from);
    assert.ok(Math.hypot(route.at(-1)[0] - target[0], route.at(-1)[1] - target[1]) <= radius);
    for (let i = 1; i < route.length; i++)
        assert.ok(router.segment(route[i - 1], route[i]), `Unsafe segment ${route[i - 1]} -> ${route[i]}`);
};

test('navigation preserves direct and already-arrived routes', () => {
    const router = new MapRouter(definition());
    assert.deepEqual(router.route([2, 2], [2.5, 2.5], 1), [[2, 2]]);
    const route = router.route([2, 2], [20, 20], 1);
    assert.equal(route.length, 2);
    verifyRoute(router, route, [2, 2], [20, 20], 1);
});

test('navigation finds the alternating gaps without smoothing through walls', () => {
    const router = new MapRouter(definition([
        { x: 8, z: 9, width: 1, depth: 18 },
        { x: 16, z: 15, width: 1, depth: 18 }
    ]));
    for (const [from, target] of [
        [[2.2, 2.2], [21, 21]],
        [[21, 21], [2.2, 2.2]],
        [[2, 20], [21, 3]]
    ]) verifyRoute(router, router.route(from, target, 0.75), from, target, 0.75);
});

test('navigation returns no path through a sealed partition', () => {
    const router = new MapRouter(definition([{ x: 12, z: 12, width: 1, depth: 24 }]));
    assert.deepEqual(router.route([3, 12], [21, 12], 0.75), []);
    verifyRoute(router, router.route([3, 12], [3, 20], 0.75), [3, 12], [3, 20], 0.75);
});

test('navigation respects custom segment clearance on fresh and cached routes', () => {
    const clear = ([x, z]) => x > 0 && x < 24 && z > 0 && z < 24 &&
        !(x > 11 && x < 13 && z < 19);
    const segment = (a, b) => {
        const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.05));
        for (let i = 0; i <= steps; i++)
            if (!clear([a[0] + (b[0] - a[0]) * i / steps, a[1] + (b[1] - a[1]) * i / steps])) return false;
        return true;
    };
    const router = new MapRouter(definition(), 0.5, clear, segment);
    for (const [from, target] of [[[3, 3], [21, 3]], [[21, 3], [3, 3]], [[4, 6], [20, 6]]]) {
        const route = router.route(from, target, 0.75);
        verifyRoute(router, route, from, target, 0.75);
        assert.deepEqual(router.route(from, target, 0.75), route);
    }
});
