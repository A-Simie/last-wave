import assert from 'node:assert/strict';
import { test } from 'node:test';

import { HospitalRun } from '../../server/HospitalRun.ts';
import { HOSPITAL_FLOORS } from '../../src/episodes/episode-02/hospitalFloors.ts';
import { propertyAct, propertyCompleteFloor, propertyPrefix } from '../fixtures/ward-actions.mjs';

const PROPERTY_SEED = 0x5eedc003;
const progressProjection = (view) => {
    const progress = view.self.progress ?? view.progress ?? {};
    return {
        wristband: progress.wristband ?? view.self.wristband ?? view.self.band,
        completedFloors: progress.completedFloors ?? view.self.completedFloors ?? view.completedFloors,
        currentFloor: progress.currentFloor ?? view.self.currentFloorProgress ?? view.currentFloor,
        progressRevision: progress.progressRevision ?? view.self.progressRevision ?? view.progressRevision,
        nextStep: progress.nextStep ?? view.self.nextStep ?? view.nextStep
    };
};
const expectedFloorRecord = (floor, prefix, explored) => ({
    floor,
    tags: prefix >= 1,
    file: prefix >= 2,
    chartReceived: prefix >= 3,
    notice: prefix >= 4,
    fuses: prefix >= 5,
    recording: prefix >= 6,
    releaseReceived: prefix >= 7,
    gate: prefix >= 8,
    exploredRoomIds: explored
});
const recordContains = (record, expected) =>
    !!record &&
    expected.floor === record.floor &&
    ['tags', 'file', 'chartReceived', 'notice', 'fuses', 'recording', 'releaseReceived', 'gate'].every(
        (key) => record[key] === expected[key]
    ) &&
    Array.isArray(record.exploredRoomIds ?? record.explored) &&
    expected.exploredRoomIds.every((id) => (record.exploredRoomIds ?? record.explored).includes(id));
const nextStepFor = (prefix, floor) =>
    ['tags', 'file', 'phone', 'notice', 'fuses', 'recording', 'phone', 'gate'][prefix] ??
    (floor < HOSPITAL_FLOORS.length - 1 ? 'stairs' : 'machine');

test('Property 1: Bug Condition - generated durable prefixes remain explicit and monotonic across reconnect', () => {
    let state = PROPERTY_SEED >>> 0;
    const counterexamples = [];
    for (let floor = 0; floor < HOSPITAL_FLOORS.length; floor++) {
        for (const id of ['a', 'b']) {
            const run = new HospitalRun();
            run.join('a', 0);
            run.join('b', 0);
            for (let completed = 0; completed < floor; completed++) propertyCompleteFloor(run, completed * 2);
            state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
            const prefix = state % 9;
            propertyPrefix(run, prefix, floor * 2);
            const beforeDuplicate = progressProjection(run.view(id));
            propertyAct(run, id, 'band');
            const afterDuplicate = progressProjection(run.view(id));
            run.disconnect(id);
            const patient = run.patients.get(id);
            patient.online = true;
            patient.lastSeen = 20001;
            const view = run.view(id);
            const projection = progressProjection(view);
            const completed = Array.from({ length: floor }, (_, completedFloor) => {
                const explored = patient.explored
                    .filter((key) => key.startsWith(`${completedFloor}:`))
                    .map((key) => key.slice(key.indexOf(':') + 1));
                return expectedFloorRecord(completedFloor, 8, explored);
            });
            const currentExplored = patient.explored
                .filter((key) => key.startsWith(`${floor}:`))
                .map((key) => key.slice(key.indexOf(':') + 1));
            const current = expectedFloorRecord(floor, prefix, currentExplored);
            const acceptedPrefixRepresented =
                projection.wristband === true &&
                Array.isArray(projection.completedFloors) &&
                projection.completedFloors.length === completed.length &&
                completed.every((record, index) => recordContains(projection.completedFloors[index], record)) &&
                recordContains(projection.currentFloor, current) &&
                projection.nextStep === nextStepFor(prefix, floor);
            const revisionIsMonotonic =
                Number.isSafeInteger(projection.progressRevision) &&
                projection.progressRevision >= 0 &&
                Number.isSafeInteger(beforeDuplicate.progressRevision) &&
                afterDuplicate.progressRevision === beforeDuplicate.progressRevision &&
                projection.progressRevision >= afterDuplicate.progressRevision;
            if (!acceptedPrefixRepresented || !revisionIsMonotonic)
                counterexamples.push({
                    role: patient.role,
                    floor,
                    prefix,
                    acceptedPrefixRepresented,
                    revisionIsMonotonic,
                    expectedNextStep: nextStepFor(prefix, floor),
                    projection,
                    viewKeys: Object.keys(view),
                    selfKeys: Object.keys(view.self)
                });
        }
    }
    assert.deepEqual(
        counterexamples,
        [],
        `seed=${PROPERTY_SEED} counterexamples=${JSON.stringify(counterexamples)}`
    );
});
