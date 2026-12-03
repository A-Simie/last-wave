import assert from 'node:assert/strict';
import { after, test } from 'node:test';

import { Client, ErrorCode, MatchMakeError } from '@colyseus/sdk';
import { createServer } from 'vite';

const vite = await createServer({
    appType: 'custom',
    envDir: false,
    server: { middlewareMode: true },
    logLevel: 'error'
});
const { HospitalSession } = await vite.ssrLoadModule('/src/networking/HospitalSession.ts');
after(() => vite.close());

const recoveryKey = 'last-wave.ward-reconnection:player-a';
const authorize = async () => ({ accountId: 'player-a', accessToken: 'verified-test-token' });
const setup = (t, failure) => {
    const values = new Map([[recoveryKey, 'ward:token']]);
    t.mock.method(Client.prototype, 'reconnect', async () => {
        throw failure;
    });
    const join = t.mock.method(Client.prototype, 'joinOrCreate', async () => {
        throw new Error('stop after matchmaking');
    });
    for (const [name, value] of Object.entries({
        location: { protocol: 'https:', hostname: 'game.example.test' },
        sessionStorage: {
            getItem: (key) => values.get(key) ?? null,
            removeItem: (key) => values.delete(key)
        }
    })) {
        const descriptor = Object.getOwnPropertyDescriptor(globalThis, name);
        Object.defineProperty(globalThis, name, { value, configurable: true });
        t.after(() => {
            if (descriptor) Object.defineProperty(globalThis, name, descriptor);
            else delete globalThis[name];
        });
    }
    return { values, join };
};

test('a proxy 522 keeps a valid ward token and makes no fresh matchmaking request', async (t) => {
    const { values, join } = setup(t, new MatchMakeError('Connection timed out', 522));
    const session = new HospitalSession(authorize);
    await assert.rejects(session.connect(), /temporarily unreachable/);
    assert.equal(values.get(recoveryKey), 'ward:token');
    assert.equal(join.mock.callCount(), 0);
    await assert.rejects(session.reconnect(), /temporarily unreachable/);
    assert.equal(values.get(recoveryKey), 'ward:token');
});

test('authoritative room expiry is recoverable without discarding other saves', async (t) => {
    const { values, join } = setup(
        t,
        new MatchMakeError('room "ward" has been disposed.', ErrorCode.MATCHMAKE_INVALID_ROOM_ID)
    );
    const session = new HospitalSession(authorize);
    await assert.rejects(session.reconnect(), /live ward has ended/);
    assert.equal(values.has(recoveryKey), false);
    assert.equal(join.mock.callCount(), 0);
    await assert.rejects(new HospitalSession(authorize).connect(), /Could not reach the ward/);
    assert.equal(join.mock.callCount(), 1);
});
