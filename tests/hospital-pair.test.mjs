import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { FILE_CODES, FUSE_CODES, ISOLATION_CODES, HospitalRun } from '../server/HospitalRun.ts';
import { HOSPITAL_FLOORS, floorCodes } from '../src/episodes/episode-02/hospitalFloors.ts';
import {
    PAIR_EXPLORATION,
    PAIR_PROPS,
    PAIR_WALLS,
    pairCanStand,
    pairClearSegment,
    stationPoint,
    wingPoint
} from '../src/episodes/episode-02/pairLayout.ts';
import { floorRects, MapRouter } from '../src/navigation/navigation.ts';

import { propertyAct, propertyAt, propertyCompleteFloor, propertyExplore } from './fixtures/ward-actions.mjs';

const map = { bounds: { x: [0, 96], z: [0, 28] }, walls: floorRects([...PAIR_WALLS, ...PAIR_PROPS]), rooms: [] };
const router = (gates) =>
    new MapRouter(
        map,
        0.5,
        ([x, z]) => pairCanStand(x, z, gates),
        (a, b) => pairClearSegment([a[0], 0, a[1]], [b[0], 0, b[1]], gates)
    );

test('both isolation wings have a walkable investigation route and cannot cross the sealed gate', () => {
    const run = new HospitalRun(1);
    for (const id of ['a', 'b']) {
        const p = run.join(id, 0);
        let point = [p.position[0], p.position[2]];
        for (const action of ['band', 'tags', 'file', 'notice', 'fuses', 'recording', 'gate']) {
            const target = stationPoint(p.role, action, p.floor);
            const route = router([]).route(point, [target[0], target[2]], 1.8);
            assert.ok(route.length, `${p.role}: reachable ${action}`);
            point = route.at(-1);
        }
        assert.deepEqual(router([]).route(point, [48, 12]), [], 'gate prevents early meeting');
    }
});

test('authoritative movement rejects teleports, wall tunnelling, malformed input and distant actions', () => {
    const run = new HospitalRun(1);
    const p = run.join('a', 0);
    assert.equal(run.move('a', { position: [48, 1.05, 12], heading: 0, active: true }, 100), false);
    assert.equal(run.move('a', { position: [NaN, 1.05, 5], heading: 0 }, 100), false);
    assert.equal(run.move('a', { position: [5, 1.05, 5], heading: 0, active: true }, 100), true);
    assert.match(run.action('a', 'file', FILE_CODES[p.role], 100), /closer/);
    assert.equal(p.file, false);
    p.position = [9, 1.05, 5];
    p.lastSeen = 100;
    assert.equal(run.move('a', { position: [11, 1.05, 5], heading: 0, active: true }, 500), false);
    const burst = new HospitalRun(1);
    burst.join('a', 0);
    let accepted = 0;
    for (let i = 1; i <= 15; i++)
        if (burst.move('a', { position: [5 + i * 0.3, 1.05, 5], heading: 0, active: true }, i)) accepted++;
    assert.ok(accepted <= 6, 'packet bursts cannot repeatedly claim a fresh position tolerance');
});

const at = (p, action) => {
    p.position = [...stationPoint(p.role, action, p.floor)];
    p.active = true;
    p.lastSeen = 10000;
};
const investigate = (run, id) => {
    const p = run.patients.get(id);
    for (const [action, value] of [['band'], ['tags'], ['file', FILE_CODES[p.role]]]) {
        at(p, action);
        run.action(id, action, value, 10000);
    }
};
const investigatePair = (run) => {
    for (const id of ['a', 'b']) investigate(run, id);
    const exchange = (kind) => {
        for (const [id, p] of run.patients) {
            at(p, 'phone');
            assert.equal(run.usePhone(id, true, 10000), true);
        }
        for (const [id] of run.patients) assert.ok(run.sharePhoneEvidence(id, kind, 10000));
        for (const [id] of run.patients) run.usePhone(id, false, 10000);
    };
    exchange('load-chart');
    for (const [id, p] of run.patients)
        for (const [action, value] of [['notice'], ['fuses', FUSE_CODES[p.role]], ['recording']]) {
            at(p, action);
            run.action(id, action, value, 10000);
        }
    exchange('transfer-strip');
    for (const [id, p] of run.patients) {
        at(p, 'gate');
        run.action(id, 'gate', ISOLATION_CODES[p.role], 10000);
        assert.equal(p.gate, true);
    }
};

test('cross-player evidence requires unlocked phones, both nearby receivers and the correct discovered packet', () => {
    const run = new HospitalRun(1);
    const a = run.join('a', 0),
        b = run.join('b', 0);
    at(a, 'phone');
    assert.equal(run.usePhone('a', true, 10000), false);
    investigate(run, 'a');
    investigate(run, 'b');
    at(a, 'fuses');
    run.action('a', 'fuses', FUSE_CODES[a.role], 10000);
    assert.equal(a.fuses, false, 'knowing the answer cannot replace partner evidence');
    at(a, 'phone');
    run.usePhone('a', true, 10000);
    assert.equal(run.sharePhoneEvidence('a', 'load-chart', 10000), null);
    at(b, 'phone');
    run.usePhone('b', true, 10000);
    a.active = false;
    b.active = false;
    assert.ok(run.sharePhoneEvidence('a', 'load-chart', 10000));
    assert.equal(b.chartReceived, true);
    assert.equal(a.chartReceived, false);
    assert.equal(run.sharePhoneEvidence('a', 'transfer-strip', 10000), null, 'unfound footage cannot be shared');
    assert.equal(run.sharePhoneEvidence('b', 'load-chart', 13000), null, 'stale presence cannot exchange clues');
    at(a, 'phone');
    a.position[2] = 9.4;
    assert.equal(run.usePhone('a', true, 10000), false, 'a wall separates the receiver from the records room');
});

test('puzzles enforce evidence prerequisites and recover from wrong sequences without losing clues', () => {
    const run = new HospitalRun(1);
    const p = run.join('a', 0);
    at(p, 'fuses');
    run.action('a', 'fuses', FUSE_CODES[p.role], 10000);
    assert.equal(p.fuses, false);
    at(p, 'band');
    run.action('a', 'band', undefined, 10000);
    at(p, 'file');
    run.action('a', 'file', '111', 10000);
    assert.equal(p.file, false);
    run.action('a', 'file', FILE_CODES[p.role], 10000);
    assert.equal(p.file, false, 'cooldown applies');
    p.lastSeen = 14000;
    run.action('a', 'file', FILE_CODES[p.role], 14000);
    assert.equal(p.file, true);
    assert.equal(p.band, true);
});

test('one operator cannot release the exit, and pause, stale heartbeat or disconnect resets simultaneous charge', () => {
    const run = new HospitalRun(1);
    run.join('a', 0);
    run.join('b', 0);
    investigatePair(run);
    const a = run.patients.get('a'),
        b = run.patients.get('b');
    at(a, 'machine');
    at(b, 'machine');
    assert.equal(run.view('a').partner.role, '018');
    run.action('a', 'machine', undefined, 10000);
    run.tick(0.1, 10100);
    assert.equal(run.surge, 0);
    run.action('b', 'machine', undefined, 10000);
    run.tick(0.1, 10100);
    assert.ok(run.surge > 0);
    a.active = false;
    run.tick(0.1, 10200);
    assert.equal(run.surge, 0);
    a.active = true;
    run.tick(0.1, 12000);
    assert.equal(run.surge, 0);
    run.disconnect('b');
    run.tick(0.1, 10100);
    assert.equal(run.unlocked, false);
});

test('two independently investigated patients sustain six seconds and escape together; identity stays hidden before meeting', () => {
    const run = new HospitalRun(1);
    run.join('a', 0);
    run.join('b', 0);
    assert.equal(run.view('a').partner, null);
    investigate(run, 'a');
    assert.equal(run.view('a').partner, null);
    investigatePair(run);
    for (const [id, p] of run.patients) {
        at(p, 'machine');
        run.action(id, 'machine', undefined, 10000);
    }
    for (let i = 0; i < 61; i++) {
        const now = 10000 + i * 100;
        for (const p of run.patients.values()) p.lastSeen = now;
        run.tick(0.1, now);
    }
    assert.equal(run.unlocked, true);
    const a = run.patients.get('a');
    at(a, 'exit');
    run.action('a', 'exit', undefined, 10000);
    assert.equal(run.escaped, true);
    assert.equal(run.view('b').escaped, true);
});

test('routing never fabricates a path across a sealed wall', () => {
    const r = new MapRouter({
        bounds: { x: [0, 10], z: [0, 10] },
        walls: [{ x: 5, z: 5, width: 0.2, depth: 10 }],
        rooms: []
    });
    assert.deepEqual(r.route([2, 5], [8, 5]), []);
});

test('navigation and server reject a diagonal that clips a doorway corner between clear endpoints', () => {
    const a = [4.6, 1.05, 16.15],
        b = [4.95, 1.05, 16.5];
    assert.equal(pairCanStand(a[0], a[2]), true);
    assert.equal(pairCanStand(b[0], b[2]), true);
    assert.equal(pairClearSegment(a, b, []), false);
    assert.equal(router([]).segment([a[0], a[2]], [b[0], b[2]]), false);
});

test('both wards have six reachable annex rooms without bypassing the isolation gates', () => {
    const definition = { ...map, bounds: { x: [0, 96], z: [-14, 28] } };
    for (const role of ['017', '018']) {
        const offset = role === '017' ? 0 : 66;
        const r = new MapRouter(
            definition,
            0.5,
            ([x, z]) => pairCanStand(x, z),
            (a, b) => pairClearSegment([a[0], 0, a[1]], [b[0], 0, b[1]], [])
        );
        for (const room of PAIR_EXPLORATION) {
            const route = r.route([offset + 5, 5], [offset + room.x, room.z], 1.2);
            assert.ok(route.length, `${role}: ${room.id} accessible`);
            for (let i = 1; i < route.length; i++) assert.equal(r.segment(route[i - 1], route[i]), true);
        }
        assert.deepEqual(r.route([offset + 15, -9], [48, 12]), []);
    }
});

test('frame-sampled movement preserves a doorway turn without authorizing wall tunnelling or excess speed', () => {
    const run = new HospitalRun(1),
        p = run.join('turn', 0);
    p.position = [2.99, 1, -3.89];
    const bend = [2.99, 1, -3.48],
        end = [3.4, 1, -3.48];
    assert.equal(run.move('turn', { position: end, heading: 0, active: true }, 100), false);
    assert.equal(run.move('turn', { position: end, heading: 0, active: true, trail: [bend, end] }, 100), true);
    const before = [...p.position];
    assert.equal(run.move('turn', { position: [8, 1, -2], heading: 0, active: true, trail: [[8, 1, -2]] }, 101), false);
    assert.deepEqual(p.position, before);
    assert.equal(run.move('turn', { position: end, heading: 0, trail: [bend] }, 200), false);
});

test('capsule clearance accepts a rounded doorway corner that an inflated square incorrectly blocks', () => {
    assert.equal(pairCanStand(3.12, -3.61), true);
    assert.equal(pairClearSegment([2.9444444, 1, -3.8333333], [3.28125, 1.036296, -3.3125], []), true);
    assert.equal(pairClearSegment([4, 1, -5], [4, 1, -3], []), false);
});

const PROPERTY_SEED = 0x5eedc003;
test('phone guidance points to the restricted file after reading toe tags for both roles on all five floors', () => {
    const counterexamples = [];
    for (let floor = 0; floor < HOSPITAL_FLOORS.length; floor++) {
        for (const id of ['a', 'b']) {
            const run = new HospitalRun();
            run.join('a', 0);
            run.join('b', 0);
            for (let completed = 0; completed < floor; completed++) propertyCompleteFloor(run, completed * 2);
            const p = run.patients.get(id);
            if (!p.band) propertyAct(run, id, 'band');
            propertyAct(run, id, 'tags');
            const text = propertyAct(run, id, 'phone');
            if (!/restricted file/i.test(text) || /wristband/i.test(text))
                counterexamples.push({ role: p.role, floor, text, band: p.band, tags: p.tags, file: p.file });
        }
    }
    assert.deepEqual(
        counterexamples,
        [],
        `seed=${PROPERTY_SEED} counterexamples=${JSON.stringify(counterexamples)}`
    );
});

const PRESERVATION_SEED = 0x5eedc102;
const deepEqual = (left, right) => JSON.stringify(left) === JSON.stringify(right);
const replyText = (result) => (typeof result === 'string' ? result : result?.text ?? '');
const durableView = (run, id) => {
    const view = run.view(id);
    const self = view.self;
    const progress = self.progress ?? view.progress ?? {};
    return {
        floor: self.floor,
        explored: [...self.explored],
        band: self.band ?? progress.wristband,
        tags: self.tags,
        file: self.file,
        notice: self.notice,
        chartReceived: self.chartReceived,
        fuses: self.fuses,
        recording: self.recording,
        releaseReceived: self.releaseReceived,
        gate: self.gate,
        unlocked: view.unlocked,
        escaped: view.escaped,
        revision: progress.progressRevision ?? self.progressRevision ?? view.progressRevision ?? 0
    };
};
const preservationRun = (floor, id) => {
    const run = new HospitalRun();
    run.join('a', 0);
    run.join('b', 0);
    const p = run.patients.get(id);
    p.floor = floor;
    return { run, p };
};

// **Validates: Requirements 3.4, 3.5, 3.6**
test('Property 2: Preservation - generated rejected and duplicate hospital traffic keeps authority for both roles and five floors', () => {
    let seed = PRESERVATION_SEED >>> 0;
    const failures = [];
    for (let floor = 0; floor < HOSPITAL_FLOORS.length; floor++) {
        for (const id of ['a', 'b']) {
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;

            {
                const { run, p } = preservationRun(floor, id);
                const target = stationPoint(p.role, 'band', floor);
                p.position = [target[0] + 5, target[1], target[2]];
                p.active = true;
                p.lastSeen = 20000;
                const before = durableView(run, id);
                const text = replyText(run.action(id, 'band', undefined, 20000));
                if (!/closer/i.test(text) || !deepEqual(durableView(run, id), before))
                    failures.push({ role: p.role, floor, kind: 'distance', text });
            }

            {
                const { run, p } = preservationRun(floor, id);
                p.position = [...stationPoint(p.role, 'band', floor)];
                p.active = true;
                p.lastSeen = 18000;
                const before = durableView(run, id);
                const text = replyText(run.action(id, 'band', undefined, 20000));
                if (!/closer/i.test(text) || !deepEqual(durableView(run, id), before))
                    failures.push({ role: p.role, floor, kind: 'freshness', text });
            }

            {
                const { run, p } = preservationRun(floor, id);
                p.position = [...stationPoint(p.role, 'file', floor)];
                p.active = true;
                p.lastSeen = 20000;
                const before = durableView(run, id);
                const text = replyText(run.action(id, 'file', floorCodes(p.role, floor).file, 20000));
                if (!/wristband/i.test(text) || !deepEqual(durableView(run, id), before))
                    failures.push({ role: p.role, floor, kind: 'wrong-order', text });
            }

            {
                const { run, p } = preservationRun(floor, id);
                p.band = true;
                p.position = [...stationPoint(p.role, 'file', floor)];
                p.active = true;
                p.lastSeen = 20000;
                const before = durableView(run, id);
                const text = replyText(run.action(id, 'file', '000', 20000));
                if (!/wrong sequence/i.test(text) || !deepEqual(durableView(run, id), before))
                    failures.push({ role: p.role, floor, kind: 'wrong-code', text });
            }

            {
                const { run, p } = preservationRun(floor, id);
                p.band = true;
                p.file = true;
                const phone = stationPoint(p.role, 'phone', floor);
                p.position = [phone[0], phone[1], 9.4];
                p.active = true;
                p.lastSeen = 20000;
                const before = durableView(run, id);
                const distance = Math.hypot(p.position[0] - phone[0], p.position[2] - phone[2]);
                const clear = pairClearSegment(p.position, phone, []);
                const accepted = run.usePhone(id, true, 20000);
                if (distance >= 2.7 || clear || accepted || !deepEqual(durableView(run, id), before))
                    failures.push({ role: p.role, floor, kind: 'line-of-sight', distance, clear, accepted });
                p.position = [...phone];
                p.lastSeen = 18000;
                if (run.usePhone(id, true, 20000))
                    failures.push({ role: p.role, floor, kind: 'stale-phone' });
            }

            {
                const { run, p } = preservationRun(floor, id);
                const offset = p.role === '017' ? 0 : 66;
                p.position = [offset + 4.6, 1.05, 16.15];
                p.lastSeen = 20000;
                p.movementCredit = 1.5;
                const before = durableView(run, id);
                const position = [...p.position];
                const accepted = run.move(
                    id,
                    { position: [offset + 4.95, 1.05, 16.5], heading: 0, active: true },
                    20000
                );
                if (accepted || !deepEqual(p.position, position) || !deepEqual(durableView(run, id), before))
                    failures.push({ role: p.role, floor, kind: 'collision', accepted });
            }

            {
                const { run, p } = preservationRun(floor, id);
                p.position = [...stationPoint(p.role, 'band', floor)];
                p.active = true;
                p.lastSeen = 20000;
                const first = replyText(run.action(id, 'band', undefined, 20000));
                const afterFirst = durableView(run, id);
                const second = replyText(run.action(id, 'band', undefined, 20000));
                if (first !== second || !deepEqual(durableView(run, id), afterFirst))
                    failures.push({ role: p.role, floor, kind: 'duplicate-action', first, second });

                const room = PAIR_EXPLORATION[seed % PAIR_EXPLORATION.length];
                p.position = [...wingPoint(p.role, room.x, room.z)];
                p.active = true;
                p.lastSeen = 20000;
                const explored = run.explore(id, room.id, 20000);
                const afterExplore = durableView(run, id);
                const duplicate = run.explore(id, room.id, 20000);
                if (!explored || !duplicate || !deepEqual(durableView(run, id), afterExplore))
                    failures.push({ role: p.role, floor, kind: 'duplicate-exploration', room: room.id });
            }

            {
                const { run, p } = preservationRun(floor, id);
                propertyAt(p, 'stairs', 20000);
                const before = durableView(run, id);
                const text = replyText(run.action(id, 'stairs', undefined, 20000));
                if (!/locked|ground floor/i.test(text) || !deepEqual(durableView(run, id), before))
                    failures.push({ role: p.role, floor, kind: 'floor-order', text });

                const start = [...p.position];
                const moved = [start[0] + (p.role === '017' ? 0.1 : -0.1), start[1], start[2]];
                const revision = durableView(run, id).revision;
                if (!run.move(id, { position: moved, heading: 0.25, active: true }, 20000))
                    failures.push({ role: p.role, floor, kind: 'valid-movement' });
                if (durableView(run, id).revision !== revision)
                    failures.push({ role: p.role, floor, kind: 'movement-revision' });
            }
        }
    }

    assert.deepEqual(failures, [], `seed=${PRESERVATION_SEED} failures=${JSON.stringify(failures)}`);
});

// **Validates: Requirements 3.4, 3.6, 3.7**
test('Property 2: Preservation - reconnect cleanup retains in-memory progress without claiming restart restoration', () => {
    const run = new HospitalRun(1);
    const p = run.join('a', 0);
    run.join('b', 0);
    propertyAct(run, 'a', 'band', undefined, 20000);
    propertyAct(run, 'a', 'tags', undefined, 20000);
    propertyExplore(run, 'a', PRESERVATION_SEED % PAIR_EXPLORATION.length, 20000);
    const accepted = durableView(run, 'a');

    p.phone = true;
    p.active = true;
    p.armed = true;
    p.cooldown = 23000;
    p.movementCredit = 0.12;
    run.surge = 2.4;
    run.disconnect('a');

    assert.equal(p.online, false);
    assert.equal(p.active, false);
    assert.equal(p.phone, false);
    assert.equal(p.armed, false);
    assert.equal(run.surge, 0);
    assert.deepEqual(durableView(run, 'a'), accepted);

    const reconnectAt = 23001;
    p.online = true;
    p.position = [5, 1.05, 5];
    p.lastSeen = reconnectAt;
    assert.equal(
        run.move('a', { position: [5.1, 1.05, 5], heading: 0, active: true }, reconnectAt),
        true,
        'fresh movement is required after reconnect'
    );
    propertyAt(p, 'file', reconnectAt);
    assert.doesNotMatch(
        replyText(run.action('a', 'file', floorCodes(p.role, p.floor).file, reconnectAt)),
        /reset|wait/i,
        'expired lock cooldown does not survive as active progress'
    );
    assert.equal(run.view('a').self.band, true);
    assert.equal(run.view('a').self.file, true);

    const restarted = new HospitalRun(1);
    restarted.join('a', 0);
    assert.equal(restarted.view('a').self.band, false);
    assert.deepEqual(restarted.view('a').self.explored, []);
    assert.equal(typeof restarted.restore, 'undefined');

    const runSource = readFileSync(new URL('../server/HospitalRun.ts', import.meta.url), 'utf8');
    const roomSource = readFileSync(new URL('../server/index.mjs', import.meta.url), 'utf8');
    const sessionSource = readFileSync(new URL('../src/networking/HospitalSession.ts', import.meta.url), 'utf8');
    assert.doesNotMatch(runSource, /OnlineAccount|SaveSystem|Supabase/i);
    assert.doesNotMatch(sessionSource, /OnlineAccount|SaveSystem|last-wave\.checkpoint|episode2\.checkpoint/i);
    assert.doesNotMatch(roomSource, /loadCheckpoint|restoreSnapshot|readCheckpoint/i);
});

// **Validates: Requirements 3.4, 3.6**
test('Property 2: Preservation - the client keeps only one enabled streamed hospital floor', () => {
    const source = readFileSync(new URL('../src/scenes/PairedHospitalScene.ts', import.meta.url), 'utf8');
    const transitionStart = source.indexOf('const next = new Entity(`hospital-floor-');
    const disableNext = source.indexOf('next.enabled = false', transitionStart);
    const destroyCurrent = source.indexOf('world.destroy()', disableNext);
    const replaceCurrent = source.indexOf('world = next', destroyCurrent);
    const enableCurrent = source.indexOf('world.enabled = true', replaceCurrent);

    assert.ok(transitionStart >= 0, `seed=${PRESERVATION_SEED}`);
    assert.ok(disableNext > transitionStart);
    assert.ok(destroyCurrent > disableNext);
    assert.ok(replaceCurrent > destroyCurrent);
    assert.ok(enableCurrent > replaceCurrent);
    assert.match(source, /let activeFloor = session\.view\.self\.floor/);
    assert.match(source, /if \(p\.floor !== activeFloor\)/);
});