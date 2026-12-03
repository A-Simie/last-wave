import assert from 'node:assert/strict';
import { test } from 'node:test';

import { OnlineAccount } from '../src/networking/OnlineAccount.ts';

const tokens = {
    access_token: 'user-access-token',
    refresh_token: 'rotate-token',
    expires_in: 3600,
    user: { id: 'user-1', email: 'player@example.test' }
};

const createStorage = () => {
    const values = new Map();
    return {
        getItem: (key) => values.get(key) ?? null,
        setItem: (key, value) => values.set(key, value),
        removeItem: (key) => values.delete(key)
    };
};

test('password sign-in calls the browser fetch with its global receiver', async (t) => {
    const fetcher = t.mock.method(globalThis, 'fetch', async function (url, init) {
        assert.equal(this, globalThis);
        assert.equal(url, 'https://project.example.test/auth/v1/token?grant_type=password');
        assert.equal(init.method, 'POST');
        return Response.json(tokens);
    });
    const account = new OnlineAccount({
        url: 'https://project.example.test',
        publicKey: 'publishable-key',
        storage: createStorage()
    });

    await account.login({ email: 'player@example.test', password: 'long-test-password' });
    assert.equal(fetcher.mock.callCount(), 1);
    assert.equal(account.signedIn, true);
});

test('registration waits for provider email confirmation when no session is issued', async () => {
    const storage = createStorage();
    const account = new OnlineAccount({
        url: 'https://project.example.test',
        publicKey: 'publishable-key',
        storage,
        fetcher: async () => Response.json({ user: { id: 'pending-user' } }, { status: 200 })
    });
    assert.equal(await account.register({ email: 'player@example.test', password: 'long-test-password' }), false);
    assert.equal(storage.getItem('last-wave.account-session.v1'), null);
    assert.equal(account.signedIn, false);
});

test('transient provider outages preserve a cached signed-in session for local play', async () => {
    const storage = createStorage();
    storage.setItem(
        'last-wave.account-session.v1',
        JSON.stringify({ ...tokens, expires_at: Date.now() + 60 * 60 * 1000 })
    );
    const account = new OnlineAccount({
        url: 'https://project.example.test',
        publicKey: 'publishable-key',
        storage,
        fetcher: async () => {
            throw new TypeError('offline');
        }
    });

    assert.equal(await account.restore(), true);
    assert.equal(account.signedIn, true);
    assert.ok(storage.getItem('last-wave.account-session.v1'));
});

test('authenticated cloud checkpoints use owner-bound REST and RPC requests', async () => {
    const storage = createStorage();
    const requests = [];
    const account = new OnlineAccount({
        url: 'https://project.example.test',
        publicKey: 'publishable-key',
        storage,
        fetcher: async (url, init) => {
            requests.push({ url: String(url), init });
            if (String(url).endsWith('/auth/v1/token?grant_type=password')) return Response.json(tokens);
            if (String(url).endsWith('/rest/v1/player_checkpoints?episode=eq.1&select=snapshot&limit=1'))
                return Response.json([{ snapshot: { version: 5, state: { area: 'tideline' } } }]);
            return Response.json({ revision: 1 });
        }
    });
    await account.login({ email: 'player@example.test', password: 'long-test-password' });
    const save = { version: 5, savedAt: Date.now(), state: { sceneId: 'foundation', area: 'tideline' } };
    await account.saveCheckpoint(1, save);
    assert.deepEqual(await account.loadCheckpoint(1), { version: 5, state: { area: 'tideline' } });
    await account.deleteCheckpoint(1);

    assert.equal(requests[0].init.headers.get('apikey'), 'publishable-key');
    assert.equal(requests[1].init.headers.get('Authorization'), 'Bearer user-access-token');
    assert.equal(requests[1].url.endsWith('/rest/v1/rpc/save_player_checkpoint'), true);
    assert.deepEqual(JSON.parse(requests[1].init.body), {
        p_episode: 1,
        p_format_version: 5,
        p_snapshot: save
    });
    assert.equal(requests[2].init.headers.get('Authorization'), 'Bearer user-access-token');
    assert.equal(requests[3].url.endsWith('/rest/v1/rpc/delete_player_checkpoint'), true);
});

test('online save rejects unsupported checkpoint versions before making a request', async () => {
    const account = new OnlineAccount({ url: 'https://project.example.test', publicKey: 'publishable-key' });
    await assert.rejects(account.saveCheckpoint(1, { version: 4 }), /Sign in/);
});
