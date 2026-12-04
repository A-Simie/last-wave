import assert from 'node:assert/strict';

import { floorCodes } from '../../src/episodes/episode-02/hospitalFloors.ts';
import { PAIR_EXPLORATION, stationPoint, wingPoint } from '../../src/episodes/episode-02/pairLayout.ts';

export const propertyAt = (p, action, now = 20000) => {
    p.position = [...stationPoint(p.role, action, p.floor)];
    p.active = true;
    p.online = true;
    p.lastSeen = now;
};
export const propertyAct = (run, id, action, value, now = 20000) => {
    const p = run.patients.get(id);
    propertyAt(p, action, now);
    return run.action(id, action, value, now);
};
export const propertyExplore = (run, id, roomIndex, now = 20000) => {
    const p = run.patients.get(id);
    const room = PAIR_EXPLORATION[roomIndex % PAIR_EXPLORATION.length];
    p.position = [...wingPoint(p.role, room.x, room.z)];
    p.active = true;
    p.lastSeen = now;
    assert.deepEqual(run.explore(id, room.id, now), { floor: p.floor, id: room.id });
    return room.id;
};
const propertyExchange = (run, kind, now = 20000) => {
    for (const [id, p] of run.patients) {
        propertyAt(p, 'phone', now);
        assert.equal(run.usePhone(id, true, now), true);
    }
    for (const id of run.patients.keys()) assert.ok(run.sharePhoneEvidence(id, kind, now));
    for (const id of run.patients.keys()) run.usePhone(id, false, now);
};
export const propertyPrefix = (run, length, seedOffset = 0) => {
    for (const [id, p] of run.patients) if (!p.band) propertyAct(run, id, 'band');
    if (length >= 1) for (const id of run.patients.keys()) propertyAct(run, id, 'tags');
    if (length >= 2)
        for (const [id, p] of run.patients) propertyAct(run, id, 'file', floorCodes(p.role, p.floor).file);
    if (length >= 3) propertyExchange(run, 'load-chart');
    if (length >= 4) for (const id of run.patients.keys()) propertyAct(run, id, 'notice');
    if (length >= 5)
        for (const [id, p] of run.patients) propertyAct(run, id, 'fuses', floorCodes(p.role, p.floor).fuses);
    if (length >= 6) for (const id of run.patients.keys()) propertyAct(run, id, 'recording');
    if (length >= 7) propertyExchange(run, 'transfer-strip');
    if (length >= 8)
        for (const [id, p] of run.patients) propertyAct(run, id, 'gate', floorCodes(p.role, p.floor).gate);
    for (const [index, id] of [...run.patients.keys()].entries()) propertyExplore(run, id, seedOffset + index);
};
export const propertyCompleteFloor = (run, seedOffset) => {
    propertyPrefix(run, 8, seedOffset);
    if (run.patients.get('a').floor < run.floorCount - 1) {
        propertyAct(run, 'a', 'stairs');
        propertyAct(run, 'b', 'stairs');
    }
};
