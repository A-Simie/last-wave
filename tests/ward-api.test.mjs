import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { test } from 'node:test';

import { WardApi } from '../server/WardApi.mjs';

test('ward API bridge authenticates requests and collapses queued checkpoints without reordering revisions', async () => {
    const key = 'test-server-key-'.repeat(3),
        revisions = [];
    let release, started;
    const first = new Promise((resolve) => {
        started = resolve;
    });
    const gate = new Promise((resolve) => {
        release = resolve;
    });
    const server = createServer(async (req, res) => {
        if (req.headers.authorization !== `Bearer ${key}`) {
            res.writeHead(401);
            res.end();
            return;
        }
        let raw = '';
        for await (const chunk of req) raw += chunk;
        const body = JSON.parse(raw);
        res.setHeader('Content-Type', 'application/json');
        if (req.url === '/internal/voice/ice') {
            assert.equal(body.patientId, 'patient-a');
            res.end(JSON.stringify({ iceServers: [], relayConfigured: false, expiresAt: null }));
            return;
        }
        assert.equal(req.url, '/internal/ward-checkpoints/ward-01');
        revisions.push(body.revision);
        if (body.revision === 1) {
            started();
            await gate;
        }
        res.end(JSON.stringify({ revision: body.revision }));
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    try {
        const api = new WardApi({ WARD_API_URL: `http://127.0.0.1:${server.address().port}`, WARD_API_KEY: key });
        const ice = await api.ice('ward-01', 'patient-a');
        assert.equal(ice.relayConfigured, false);
        const publisher = api.publisher('ward-01');
        publisher.publish(1, { clue: 'band' });
        await first;
        publisher.publish(2, { clue: 'file' });
        publisher.publish(3, { clue: 'phone-exchange' });
        release();
        await publisher.finish();
        assert.deepEqual(revisions, [1, 3]);
    } finally {
        release();
        await new Promise((resolve) => server.close(resolve));
    }
});

test('ward ICE uses configured STUN when the private bridge is unavailable', async () => {
    const server = createServer((_req, res) => res.writeHead(503).end());
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    try {
        const api = new WardApi({
            WARD_API_URL: `http://127.0.0.1:${server.address().port}`,
            WARD_API_KEY: 'test-server-key-'.repeat(3),
            STUN_URLS: 'stun:stun.example.test:3478'
        });
        assert.deepEqual(await api.ice('ward-01', 'patient-a'), {
            iceServers: [{ urls: ['stun:stun.example.test:3478'] }],
            expiresAt: null,
            relayConfigured: false
        });
    } finally {
        await new Promise((resolve) => server.close(resolve));
    }
});
