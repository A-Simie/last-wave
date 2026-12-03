import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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

test('a stored session remains inactive while Supabase is unavailable', async () => {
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

    assert.equal(await account.restore(), false);
    assert.equal(account.signedIn, false);
    assert.equal(account.accountId, null);
    await assert.rejects(account.wardCredentials(), /sign in/i);
    assert.ok(storage.getItem('last-wave.account-session.v1'));
});

test('restore validates the stored bearer and activates the identity supplied by Supabase', async () => {
    const storage = createStorage();
    storage.setItem('last-wave.account-session.v1', JSON.stringify({ ...tokens, expires_at: Date.now() + 120_000 }));
    const account = new OnlineAccount({
        url: 'https://project.example.test',
        publicKey: 'publishable-key',
        storage,
        fetcher: async (url, init) => {
            assert.equal(url, 'https://project.example.test/auth/v1/user');
            assert.equal(init.headers.get('Authorization'), 'Bearer user-access-token');
            return Response.json(tokens.user);
        }
    });
    assert.equal(account.accountId, null);
    assert.equal(await account.restore(), true);
    assert.equal(account.accountId, 'user-1');
    assert.deepEqual(await account.wardCredentials(), { accountId: 'user-1', accessToken: 'user-access-token' });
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

const PRESERVATION_SEED = 0x5eedc102;

// **Validates: Requirements 3.3, 3.8**
test('Property 2: Preservation - owner-scoped writes serialize and use only publishable browser credentials', async () => {
    const requests = [];
    let started = 0;
    let releaseFirst;
    const firstGate = new Promise((resolve) => {
        releaseFirst = resolve;
    });
    const account = new OnlineAccount({
        url: 'https://project.example.test',
        publicKey: 'publishable-key',
        storage: createStorage(),
        fetcher: async (url, init) => {
            const path = String(url);
            if (path.endsWith('/auth/v1/token?grant_type=password')) return Response.json(tokens);
            if (path.endsWith('/rest/v1/rpc/save_player_checkpoint')) {
                const index = started++;
                requests.push({
                    authorization: init.headers.get('Authorization'),
                    apiKey: init.headers.get('apikey'),
                    body: JSON.parse(init.body)
                });
                if (index === 0) {
                    await firstGate;
                    return Response.json({ message: 'temporary outage' }, { status: 503 });
                }
                return Response.json({ revision: index + 1 });
            }
            return new Response(null, { status: 204 });
        }
    });
    await account.login({ email: 'player@example.test', password: 'long-test-password' });

    const checkpoint = { version: 5, savedAt: PRESERVATION_SEED, state: { sceneId: 'foundation' } };
    const first = account.saveCheckpoint(1, checkpoint);
    const second = account.saveCheckpoint(1, { ...checkpoint, savedAt: PRESERVATION_SEED + 1 });
    await new Promise((resolve) => setTimeout(resolve, 0));
    assert.equal(started, 1, `seed=${PRESERVATION_SEED}`);
    releaseFirst();
    const results = await Promise.allSettled([first, second]);

    assert.deepEqual(
        results.map(({ status }) => status),
        ['rejected', 'fulfilled']
    );
    assert.deepEqual(
        requests.map(({ authorization, apiKey, body }) => ({
            authorization,
            apiKey,
            episode: body.p_episode,
            version: body.p_format_version,
            hasOwnerOverride: Object.keys(body).some((key) => /owner|user/i.test(key))
        })),
        [
            {
                authorization: 'Bearer user-access-token',
                apiKey: 'publishable-key',
                episode: 1,
                version: 5,
                hasOwnerOverride: false
            },
            {
                authorization: 'Bearer user-access-token',
                apiKey: 'publishable-key',
                episode: 1,
                version: 5,
                hasOwnerOverride: false
            }
        ]
    );

    const source = readFileSync(new URL('../src/networking/OnlineAccount.ts', import.meta.url), 'utf8');
    const example = readFileSync(new URL('../.env.example', import.meta.url), 'utf8');
    assert.match(source, /VITE_SUPABASE_URL/);
    assert.match(source, /VITE_SUPABASE_ANON_KEY/);
    assert.doesNotMatch(`${source}\n${example}`, /SUPABASE_SERVICE_ROLE|SERVICE_ROLE_KEY|service-role/i);
});

// **Validates: Requirements 3.8**
test('Property 2: Preservation - authentication failure and provider-offline sign-out retain production gating', async () => {
    const failedStorage = createStorage();
    const failed = new OnlineAccount({
        url: 'https://project.example.test',
        publicKey: 'publishable-key',
        storage: failedStorage,
        fetcher: async () => Response.json({ message: 'invalid credentials' }, { status: 401 })
    });
    await assert.rejects(
        failed.login({ email: 'player@example.test', password: 'long-test-password' }),
        /returned 401/
    );
    assert.equal(failed.signedIn, false);
    assert.equal(failedStorage.getItem('last-wave.account-session.v1'), null);

    let offline = false;
    const signedInStorage = createStorage();
    const signedIn = new OnlineAccount({
        url: 'https://project.example.test',
        publicKey: 'publishable-key',
        storage: signedInStorage,
        fetcher: async () => {
            if (offline) throw new TypeError('offline');
            return Response.json(tokens);
        }
    });
    await signedIn.login({ email: 'player@example.test', password: 'long-test-password' });
    offline = true;
    await signedIn.signOut();
    assert.equal(signedIn.signedIn, false);
    assert.equal(signedInStorage.getItem('last-wave.account-session.v1'), null);
});
