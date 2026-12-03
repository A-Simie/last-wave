import assert from 'node:assert/strict';
import test from 'node:test';

import {
    COMPACT_LANTERN_COUNT,
    HOSPITAL_LANTERN_SPOTS,
    HOSPITAL_PUMPKIN_SPOTS,
    compactPumpkinSpots,
    lanternSize
} from '../src/episodes/episode-02/hospitalDressing.ts';
import {
    PAIR_BARRIERS,
    PAIR_EXIT,
    PAIR_GATES,
    PAIR_MACHINES,
    PAIR_PROPS,
    PAIR_WALLS,
    ROLES,
    insidePairFloor,
    wingOffset
} from '../src/episodes/episode-02/pairLayout.ts';

/** Half the footprint of a carved pumpkin, including its stem and face plates. */
const PUMPKIN_RADIUS = 0.26;

const solids = [...PAIR_WALLS, ...PAIR_PROPS, ...PAIR_BARRIERS, ...PAIR_MACHINES, ...Object.values(PAIR_GATES), PAIR_EXIT];

test('solid hospital geometry stays axis aligned, so footprint checks below are valid', () => {
    for (const box of solids) assert.ok(!box.yaw, `${box.name} is rotated; the overlap check needs updating`);
});

test('every carved pumpkin sits inside the walkable floor of both wings', () => {
    for (const role of ROLES) {
        const offset = wingOffset(role);
        for (const [x, z] of HOSPITAL_PUMPKIN_SPOTS) {
            assert.ok(
                insidePairFloor(x + offset, z),
                `pumpkin ${x},${z} falls outside wing ${role} at world x ${x + offset}`
            );
        }
    }
});

test('no carved pumpkin overlaps a wall, prop, barrier, machine, gate or the service exit', () => {
    for (const role of ROLES) {
        const offset = wingOffset(role);
        for (const [px, pz] of HOSPITAL_PUMPKIN_SPOTS) {
            const x = px + offset;
            for (const box of solids) {
                const overlapX = Math.abs(x - box.position[0]) < box.size[0] / 2 + PUMPKIN_RADIUS;
                const overlapZ = Math.abs(pz - box.position[2]) < box.size[2] / 2 + PUMPKIN_RADIUS;
                assert.ok(!(overlapX && overlapZ), `pumpkin ${px},${pz} in wing ${role} clips ${box.name}`);
            }
        }
    }
});

test('every lantern pumpkin sits inside the walkable floor of both wings', () => {
    for (const role of ROLES) {
        const offset = wingOffset(role);
        for (const [x, z] of HOSPITAL_LANTERN_SPOTS) {
            assert.ok(insidePairFloor(x + offset, z), `lantern ${x},${z} falls outside wing ${role}`);
        }
    }
});

test('no lantern pumpkin overlaps a wall, prop, barrier, machine, gate or the service exit', () => {
    for (const role of ROLES) {
        const offset = wingOffset(role);
        HOSPITAL_LANTERN_SPOTS.forEach(([px, pz], index) => {
            const x = px + offset;
            const radius = lanternSize(index) / 2;
            for (const box of solids) {
                const overlapX = Math.abs(x - box.position[0]) < box.size[0] / 2 + radius;
                const overlapZ = Math.abs(pz - box.position[2]) < box.size[2] / 2 + radius;
                assert.ok(!(overlapX && overlapZ), `lantern ${px},${pz} in wing ${role} clips ${box.name}`);
            }
        });
    }
});

test('the reduced lantern count stays inside the available spots', () => {
    assert.ok(COMPACT_LANTERN_COUNT > 0 && COMPACT_LANTERN_COUNT < HOSPITAL_LANTERN_SPOTS.length);
});

test('the mobile pumpkin set keeps every other spot', () => {
    const compact = compactPumpkinSpots();
    assert.equal(compact.length, Math.ceil(HOSPITAL_PUMPKIN_SPOTS.length / 2));
    assert.deepEqual(compact, HOSPITAL_PUMPKIN_SPOTS.filter((_, i) => i % 2 === 0));
    assert.ok(compact.length < HOSPITAL_PUMPKIN_SPOTS.length);
});
