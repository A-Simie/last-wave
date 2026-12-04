import assert from 'node:assert/strict';
import { after, test } from 'node:test';

import { createServer as createViteServer } from 'vite';

import { HospitalRun } from '../../server/HospitalRun.ts';

const vite = await createViteServer({
    root: process.cwd(),
    appType: 'custom',
    logLevel: 'error',
    server: { middlewareMode: true }
});
const { HospitalSession } = await vite.ssrLoadModule('/src/networking/HospitalSession.ts');
after(async () => vite.close());

const PROPERTY_SEED = 0x5eedc004;

class TestRoom {
    connection = { isOpen: true, close: () => undefined };
    reconnection = { enabled: false };
    reconnectionToken = 'property-reconnection-token';
    handlers = new Map();
    sent = [];

    onMessage(type, handler) {
        const handlers = this.handlers.get(type) ?? [];
        handlers.push(handler);
        this.handlers.set(type, handlers);
    }

    onDrop(handler) {
        this.onMessage('drop', handler);
    }

    onLeave(handler) {
        this.onMessage('leave', handler);
    }

    onError(handler) {
        this.onMessage('error', handler);
    }

    emit(type, data) {
        for (const handler of this.handlers.get(type) ?? []) handler(data);
    }

    send(type, data) {
        this.sent.push({ type, data });
    }
    async leave() {
        return undefined;
    }
}

const authorize = async () => ({ accountId: 'player-a', accessToken: 'verified-test-token' });

const floorRecord = (floor = 0) => ({
    floor,
    tags: false,
    file: false,
    notice: false,
    chartReceived: false,
    fuses: false,
    recording: false,
    releaseReceived: false,
    gate: false,
    exploredRoomIds: []
});

const wardView = (revision, position = [5, 1.05, 5], partnerPosition = [71, 1.05, 5]) => {
    const run = new HospitalRun();
    run.join('a', 0);
    run.join('b', 0);
    const view = run.view('a');
    const currentFloor = floorRecord();
    return {
        ...view,
        partnerOnline: true,
        partner: { position: [...partnerPosition], heading: 0, role: '018' },
        progressRevision: revision,
        nextStep: 'band',
        completedFloors: [],
        currentFloor,
        self: {
            ...view.self,
            position: [...position],
            progressRevision: revision,
            nextStep: 'band',
            completedFloors: [],
            currentFloorProgress: currentFloor,
            progress: {
                wristband: false,
                progressRevision: revision,
                nextStep: 'band',
                completedFloors: [],
                currentFloor
            }
        }
    };
};

const attach = async (session, room) => {
    session.room = room;
    const ready = session.waitForWard(room, true, new AbortController().signal);
    room.emit('ward', wardView(5));
    await ready;
};

test('Property 1: Bug Condition - regressing ward views are ignored while equal revisions remain live', async (t) => {
    const session = new HospitalSession(authorize);
    const room = new TestRoom();
    t.after(() => session.destroy());
    await attach(session, room);

    let state = PROPERTY_SEED >>> 0;
    const counterexamples = [];
    let latestEqualPosition = session.view.self.position;
    for (let i = 0; i < 16; i++) {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        const revision = state % 3 === 0 ? 4 : 5;
        const position = [5 + i / 100, 1.05, 5];
        room.emit('ward', wardView(revision, position));
        if (revision === 5) latestEqualPosition = position;
        if (session.view.progressRevision < 5)
            counterexamples.push({
                index: i,
                incomingRevision: revision,
                acceptedRevision: session.view.progressRevision
            });
    }

    assert.deepEqual(counterexamples, [], `seed=${PROPERTY_SEED} counterexamples=${JSON.stringify(counterexamples)}`);
    assert.deepEqual(session.view.self.position, latestEqualPosition);
});

test('Property 1: Bug Condition - success replies wait for their authoritative progress revision', async (t) => {
    const session = new HospitalSession(authorize);
    const room = new TestRoom();
    const replies = [];
    session.onReply = (action, text) => replies.push({ action, text });
    t.after(() => session.destroy());
    await attach(session, room);

    room.emit('reply', { action: 'file', text: 'Restricted file accepted.', progressRevision: 6 });
    const beforeView = [...replies];
    room.emit('ward', wardView(6));
    const afterView = [...replies];

    assert.deepEqual(
        { beforeView, afterView },
        {
            beforeView: [],
            afterView: [{ action: 'file', text: 'Restricted file accepted.' }]
        },
        `seed=${PROPERTY_SEED + 1} counterexample=${JSON.stringify({ beforeView, afterView })}`
    );
});

const PRESERVATION_SEED = 0x5eedc102;

// **Validates: Requirements 3.4, 3.5, 3.7**
test('Property 2: Preservation - equal-revision movement and partner views stay live while disconnect closes transient phone state', async (t) => {
    const session = new HospitalSession(authorize);
    const room = new TestRoom();
    const phoneStates = [];
    session.onPhone = (type, data) => phoneStates.push({ type, data });
    t.after(() => session.destroy());
    await attach(session, room);

    const durable = JSON.stringify({
        revision: session.view.progressRevision,
        floor: session.view.self.floor,
        currentFloor: session.view.self.currentFloorProgress,
        completedFloors: session.view.self.completedFloors
    });
    let seed = PRESERVATION_SEED >>> 0;
    let expectedSelf = session.view.self.position;
    let expectedPartner = session.view.partner.position;
    for (let index = 0; index < 20; index++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        expectedSelf = [5 + (seed % 30) / 100, 1.05, 5 + index / 100];
        expectedPartner = [71 - (seed % 25) / 100, 1.05, 5 - index / 100];
        room.emit('ward', wardView(5, expectedSelf, expectedPartner));
        assert.equal(session.view.progressRevision, 5, `seed=${PRESERVATION_SEED} index=${index}`);
    }

    assert.deepEqual(session.view.self.position, expectedSelf);
    assert.deepEqual(session.view.partner.position, expectedPartner);
    assert.equal(
        JSON.stringify({
            revision: session.view.progressRevision,
            floor: session.view.self.floor,
            currentFloor: session.view.self.currentFloorProgress,
            completedFloors: session.view.self.completedFloors
        }),
        durable
    );

    session.move([expectedSelf[0] + 0.01, expectedSelf[1], expectedSelf[2]], 0.2, true);
    assert.equal(room.sent.at(-1).type, 'move');
    assert.equal(session.view.progressRevision, 5);

    room.emit('drop');
    assert.equal(session.connected, false);
    assert.match(session.status, /Connection interrupted/);
    assert.deepEqual(phoneStates.at(-1), {
        type: 'phone-state',
        data: {
            available: false,
            localAtPhone: false,
            partnerAtPhone: false,
            role: '017'
        }
    });
    assert.equal(session.view.progressRevision, 5);
});
