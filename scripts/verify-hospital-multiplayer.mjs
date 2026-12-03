import assert from 'node:assert/strict';

import { floorCodes } from '../src/episodes/episode-02/hospitalFloors.ts';
import {
    PAIR_PROPS,
    PAIR_WALLS,
    pairCanStand,
    pairClearSegment,
    stationPoint
} from '../src/episodes/episode-02/pairLayout.ts';
import { floorRects, MapRouter } from '../src/navigation/navigation.ts';

import { verificationWardClient } from './verification-account.mjs';

const wardUrl = process.env.WARD_URL ?? 'ws://127.0.0.1:2567';
const [client, partnerClient] = await Promise.all([
    verificationWardClient(wardUrl, 'A'),
    verificationWardClient(wardUrl, 'B')
]);
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const wait = async (condition, label, timeout = 15000) => {
    const start = Date.now();
    while (!condition()) {
        if (Date.now() - start > timeout) throw new Error(`Timeout: ${label}`);
        await delay(30);
    }
};
const peers = [];
const attach = (room, existing) => {
    room.reconnection.enabled = false;
    const peer = existing ?? { view: null, position: null, replies: [], corrections: 0 };
    peer.room = room;
    room.onMessage('ward', (view) => {
        if (peer.view && peer.view.self.floor !== view.self.floor) peer.position = [...view.self.position];
        peer.view = view;
        peer.position ??= [...view.self.position];
    });
    room.onMessage('reply', (reply) => peer.replies.push(reply));
    room.onMessage('radio', (message) => {
        peer.lastRadio = message;
    });
    room.onMessage('correction', (position) => {
        peer.corrections++;
        console.error('Movement correction', {
            role: peer.view?.self.role,
            floor: peer.view?.self.floor,
            action: peer.action,
            position,
            sent: peer.position
        });
    });
    room.onMessage('phone-state', (state) => {
        peer.phone = state;
    });
    room.onMessage('phone-ice', (ice) => {
        peer.ice = ice;
    });
    room.onMessage('phone-text', (message) => {
        (peer.messages ??= []).push(message);
    });
    room.onMessage('phone-signal', (signal) => {
        (peer.signals ??= []).push(signal);
    });
    return peer;
};
const sendMove = (p, active = true) => p.room.send('move', { position: p.position, heading: 0, active });
const heartbeat = setInterval(
    () =>
        peers.forEach((p) => {
            if (p.room.connection.isOpen && !p.walking) sendMove(p);
        }),
    250
);
const walk = async (p, action) => {
    p.walking = true;
    const target = stationPoint(p.view.self.role, action, p.view.self.floor);
    const definition = {
        bounds: { x: [0, 96], z: [-14, 28] },
        walls: floorRects([...PAIR_WALLS, ...PAIR_PROPS]),
        rooms: []
    };
    const router = new MapRouter(
        definition,
        0.5,
        ([x, z]) => pairCanStand(x, z, p.view.gates, p.view.unlocked),
        (a, b) => pairClearSegment([a[0], 0, a[1]], [b[0], 0, b[1]], p.view.gates, p.view.unlocked)
    );
    const route = router.route([p.position[0], p.position[2]], [target[0], target[2]], 1.65);
    assert.ok(route.length, `${p.view.self.role} route to ${action}`);
    for (const [x, z] of route.slice(1)) {
        const start = [...p.position],
            distance = Math.hypot(x - start[0], z - start[2]),
            count = Math.max(1, Math.ceil(distance / 0.45));
        for (let i = 1; i <= count; i++) {
            p.position = [start[0] + ((x - start[0]) * i) / count, 1.05, start[2] + ((z - start[2]) * i) / count];
            sendMove(p);
            await delay(80);
        }
    }
    await delay(140);
    p.walking = false;
};
const act = async (p, action, value) => {
    p.action = action;
    p.walking = true;
    sendMove(p);
    const before = p.replies.length;
    p.room.send('action', { action, value });
    await wait(() => p.replies.length > before, action);
    p.walking = false;
    return p.replies.at(-1).text;
};

try {
    const cancelled = attach(await client.joinOrCreate('hospital'));
    await wait(() => cancelled.view, 'waiting seat');
    assert.equal(cancelled.view.partnerOnline, false);
    await cancelled.room.leave();
    const waiting = attach(await client.joinOrCreate('hospital'));
    peers.push(waiting);
    await wait(() => waiting.view, 'replacement waiting seat');
    assert.equal(waiting.view.partnerOnline, false);
    assert.equal(waiting.view.self.role, '017');
    peers.push(attach(await partnerClient.joinOrCreate('hospital')));
    await wait(() => peers.every((p) => p.view?.partnerOnline), 'paired state');
    assert.equal(peers[0].room.roomId, peers[1].room.roomId);
    assert.notEqual(peers[0].view.self.role, peers[1].view.self.role);
    assert.ok(peers.every((p) => p.view.partner === null));
    console.log('PASS two real clients paired in separate wings; positions hidden');
    const p = peers[0];
    await walk(p, 'band');
    await act(p, 'band');
    assert.equal(p.view.self.band, true);
    const token = p.room.reconnectionToken;
    p.room.connection.close();
    await wait(() => !peers[1].view.partnerOnline, 'disconnect propagated');
    const otherSearch = attach(await partnerClient.joinOrCreate('hospital'));
    try {
        await wait(() => otherSearch.view, 'other search waiting');
        assert.notEqual(otherSearch.room.roomId, peers[1].room.roomId);
        assert.equal(otherSearch.view.partnerOnline, false);
    } finally {
        await otherSearch.room.leave();
    }
    await delay(200);
    attach(await client.reconnect(token), p);
    await wait(() => peers[1].view.partnerOnline && p.view.self.band, 'reconnection retains evidence');
    console.log('PASS disconnect/reconnection retains role and evidence');
    const phase = async (actions) =>
        Promise.all(
            peers.map(async (peer) => {
                for (const action of actions) {
                    await walk(peer, action);
                    await act(
                        peer,
                        action,
                        action === 'file'
                            ? floorCodes(peer.view.self.role, peer.view.self.floor).file
                            : action === 'fuses'
                              ? floorCodes(peer.view.self.role, peer.view.self.floor).fuses
                              : action === 'gate'
                                ? floorCodes(peer.view.self.role, peer.view.self.floor).gate
                                : undefined
                    );
                }
            })
        );
    const exchange = async (kind, flag) => {
        await Promise.all(peers.map((peer) => walk(peer, 'phone')));
        for (const peer of peers) peer.room.send('phone-use', { open: true });
        await wait(
            () => peers.every((peer) => peer.phone?.localAtPhone && peer.phone?.partnerAtPhone),
            'both receivers'
        );
        const requestId = (peers[0].lastIceRequest ?? 0) + 1;
        peers[0].lastIceRequest = requestId;
        peers[0].room.send('phone-ice', { requestId });
        await wait(() => peers[0].ice?.requestId === requestId, 'correlated ICE response');
        const received = peers[1].signals?.length ?? 0;
        peers[0].room.send('phone-signal', { type: 'ready', ready: true });
        await wait(() => (peers[1].signals?.length ?? 0) > received, 'authorized signaling');
        peers[0].room.send('phone-text', 'I found a register addressed to your ward.');
        await wait(
            () => peers.every((peer) => peer.messages?.some((m) => m.text.includes('register addressed'))),
            'text reaches both receivers'
        );
        for (const peer of peers) peer.room.send('phone-share', kind);
        await wait(() => peers.every((peer) => peer.view.self[flag]), 'reciprocal evidence');
        for (const peer of peers) peer.room.send('phone-use', { open: false });
        await wait(() => peers.every((peer) => !peer.phone.localAtPhone), 'receivers replaced');
        console.log(`PASS live phone ${kind}: authorized ICE/signaling/text and reciprocal clue handoff`);
    };
    for (let floor = 0; floor < peers[0].view.floorCount; floor++) {
        await phase(['band', 'tags', 'file']);
        await exchange('load-chart', 'chartReceived');
        await phase(['notice', 'fuses', 'recording']);
        await exchange('transfer-strip', 'releaseReceived');
        await phase(['gate']);
        assert.ok(peers.every((peer) => peer.view.self.gate));
        if (floor < peers[0].view.floorCount - 1) {
            assert.ok(peers.every((peer) => peer.view.partner === null && peer.view.gates.length === 0));
            await phase(['stairs']);
            await wait(() => peers.every((peer) => peer.view.self.floor === floor + 1), 'both descend');
            console.log(
                `PASS floor ${peers[0].view.floorCount - floor}: reciprocal authorization, sealed wings and server-authorized descent`
            );
        }
    }
    await Promise.all(peers.map((peer) => walk(peer, 'machine')));
    await wait(() => peers.every((peer) => peer.view.partner), 'reunion');
    console.log('PASS independent investigations and physical reunion');
    await act(peers[0], 'machine');
    await delay(500);
    assert.equal(peers[0].view.surge, 0);
    await act(peers[1], 'machine');
    await wait(() => peers[0].view.surge > 0.5, 'surge begins');
    sendMove(peers[1], false);
    await delay(140);
    assert.equal(peers[0].view.surge, 0);
    await act(peers[1], 'machine');
    await wait(() => peers.every((peer) => peer.view.unlocked), 'six-second paired release', 12000);
    await walk(peers[0], 'exit');
    await act(peers[0], 'exit');
    await wait(() => peers.every((peer) => peer.view.escaped), 'shared escape');
    assert.ok(
        peers.every((peer) => peer.corrections === 0),
        JSON.stringify(peers.map((peer) => peer.corrections))
    );
    console.log(
        'PASS solo rejection, pause cancellation, sustained dual surge and shared escape; no movement corrections'
    );
} finally {
    clearInterval(heartbeat);
    await Promise.allSettled(peers.map((p) => p.room.leave()));
}
