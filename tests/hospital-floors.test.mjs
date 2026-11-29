import assert from 'node:assert/strict';
import { test } from 'node:test';

import { HospitalRun } from '../server/HospitalRun.ts';
import { createFloorEvidence } from '../src/episodes/episode-02/hospitalFloorEvidence.ts';
import { HOSPITAL_FLOORS, floorCodes } from '../src/episodes/episode-02/hospitalFloors.ts';
import { PAIR_ROOMS, PAIR_SPAWNS, stationPoint } from '../src/episodes/episode-02/pairLayout.ts';

const at = (p, action) => {
    p.position = stationPoint(p.role, action, p.floor);
    p.lastSeen = 10000;
    p.active = true;
};
const act = (run, id, action, value) => {
    at(run.patients.get(id), action);
    return run.action(id, action, value, 10000);
};
const exchange = (run, kind) => {
    for (const [id, p] of run.patients) {
        at(p, 'phone');
        assert.equal(run.usePhone(id, true, 10000), true);
    }
    for (const id of run.patients.keys()) assert.ok(run.sharePhoneEvidence(id, kind, 10000));
};
test('five floors each contain twelve rooms per wing and distinct persistent evidence', () => {
    assert.equal(HOSPITAL_FLOORS.length, 5);
    assert.equal(PAIR_ROOMS.length, 12);
    assert.equal(PAIR_ROOMS.length * HOSPITAL_FLOORS.length * 2, 120);
    for (const role of ['017', '018']) {
        const evidence = HOSPITAL_FLOORS.flatMap((_, floor) => createFloorEvidence(role, floor));
        assert.equal(new Set(evidence.map((c) => c.id)).size, evidence.length);
        assert.equal(new Set(HOSPITAL_FLOORS.map((_, floor) => floorCodes(role, floor).file)).size, 5);
    }
});
test('authoritative stair access rejects skipping and all five floors require reciprocal evidence before the final reunion', () => {
    const run = new HospitalRun();
    const a = run.join('a', 0),
        b = run.join('b', 0);
    act(run, 'a', 'stairs');
    assert.equal(a.floor, 0);
    assert.equal(run.move('a', { position: [5, 8, 5], heading: 0, active: true, floor: 4 }, 10000), false);
    for (let floor = 0; floor < 5; floor++) {
        for (const [id, p] of run.patients) {
            assert.equal(p.floor, floor);
            assert.equal(p.chartReceived, false);
            act(run, id, 'band');
            act(run, id, 'tags');
            act(run, id, 'file', floorCodes(p.role, floor).file);
            assert.equal(p.file, true);
            act(run, id, 'fuses', floorCodes(p.role, floor).fuses);
            assert.equal(p.fuses, false, 'answers alone do not replace the partner exchange');
        }
        if (floor === 0) {
            a.position = [2.5, 1.05, -7];
            a.active = true;
            a.lastSeen = 10000;
            assert.deepEqual(run.explore('a', 'quarantine', 10000), { floor: 0, id: 'quarantine' });
        }
        exchange(run, 'load-chart');
        for (const [id, p] of run.patients) {
            act(run, id, 'fuses', floorCodes(p.role, floor).fuses);
            act(run, id, 'recording');
            assert.equal(p.recording, true);
        }
        exchange(run, 'transfer-strip');
        for (const [id, p] of run.patients) {
            act(run, id, 'gate', floorCodes(p.role, floor).gate);
            assert.equal(p.gate, true);
        }
        if (floor < 4) {
            assert.deepEqual(run.gates, []);
            act(run, 'a', 'stairs');
            assert.equal(a.floor, floor + 1);
            assert.deepEqual(a.position, PAIR_SPAWNS[a.role]);
            assert.equal(a.file, false);
            assert.equal(a.phone, false);
            at(a, 'phone');
            a.file = true;
            run.usePhone('a', true, 10000);
            at(b, 'phone');
            run.usePhone('b', true, 10000);
            assert.equal(run.phonePeer('a', 10000), null, 'different floors cannot relay voice or clues');
            a.file = false;
            act(run, 'b', 'stairs');
            assert.equal(b.floor, floor + 1);
            run.tick(0.2, 10000);
            assert.equal(run.revealed, false);
        }
    }
    assert.equal(run.gates.length, 2);
    assert.deepEqual(a.explored, ['0:quarantine']);
    assert.deepEqual(run.view('a').self.explored, ['0:quarantine']);
    for (const id of run.patients.keys()) act(run, id, 'machine');
    for (let i = 0; i < 61; i++) {
        for (const p of run.patients.values()) p.lastSeen = 10000 + i * 100;
        run.tick(0.1, 10000 + i * 100);
    }
    assert.equal(run.revealed, true);
    assert.equal(run.unlocked, true);
    act(run, 'a', 'exit');
    assert.equal(run.escaped, true);
    const before = a.floor;
    act(run, 'a', 'stairs');
    assert.equal(a.floor, before);
});

test('optional discoveries are proximity-authorized, idempotent and retained through disconnect snapshots', () => {
    const run = new HospitalRun(),
        p = run.join('notes', 0);
    p.active = true;
    p.lastSeen = 10000;
    assert.equal(run.explore('notes', 'archive', 10000), null);
    assert.equal(run.explore('notes', '../../unknown', 10000), null);
    p.position = [12.5, 1.05, -7];
    assert.ok(run.explore('notes', 'archive', 10000));
    assert.ok(run.explore('notes', 'archive', 10000));
    assert.equal(p.explored.length, 1);
    run.disconnect('notes');
    assert.deepEqual(run.view('notes').self.explored, ['0:archive']);
    const snapshot = run.view('notes');
    snapshot.self.explored.push('forged');
    assert.deepEqual(p.explored, ['0:archive']);
});
