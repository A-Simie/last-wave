import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';

import { OnlineAccount } from '../src/networking/OnlineAccount.ts';

import { verificationCredentials } from './verification-account.mjs';

const url = (process.env.VITE_SUPABASE_URL ?? '').replace(/\/$/, '');
const publicKey = process.env.VITE_SUPABASE_ANON_KEY ?? '';
const SESSION_KEY = 'last-wave.account-session.v1';
const REQUEST_TIMEOUT_MS = 8_000;

if (!url || !publicKey) {
    console.error(
        'Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY first, then run:\n' +
            '  node --env-file-if-exists=.env scripts/verify-supabase.mjs'
    );
    process.exit(2);
}

const results = [];
let failures = 0;

const report = {
    startedAt: new Date().toISOString(),
    node: process.version,
    project: new URL(url).host,
    command: 'node --env-file-if-exists=.env scripts/verify-supabase.mjs',
    checks: results
};

const writeReport = async () => {
    report.finishedAt = new Date().toISOString();
    report.failures = failures;
    const directory = new URL('../verification.local/supabase/', import.meta.url);
    await mkdir(directory, { recursive: true });
    await writeFile(new URL('verification.json', directory), `${JSON.stringify(report, null, 2)}\n`);
    console.log('\nReport: verification.local/supabase/verification.json');
};

const createStorage = () => {
    const values = new Map();
    return {
        getItem: (key) => values.get(key) ?? null,
        setItem: (key, value) => values.set(key, value),
        removeItem: (key) => values.delete(key)
    };
};

const accessToken = (storage) => {
    const raw = storage.getItem(SESSION_KEY);
    assert.ok(raw, 'The signed-in session was not stored.');
    const token = JSON.parse(raw).access_token;
    assert.ok(token, 'The stored session carries no access token.');
    return token;
};

const restRequest = async (path, bearer, options = {}) => {
    const response = await fetch(`${url}${path}`, {
        ...options,
        headers: { apikey: publicKey, 'Content-Type': 'application/json', Authorization: `Bearer ${bearer}` },
        cache: 'no-store',
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
    });
    return { status: response.status, body: response.status === 204 ? '' : await response.text() };
};

const episodeSave = (episode, marker) => ({
    version: episode === 1 ? 5 : 1,
    savedAt: Date.now(),
    state: episode === 1 ? { sceneId: 'foundation', area: 'tideline', marker } : { stage: 0, marker }
});

const enterAccount = async (credentials) => {
    const storage = createStorage();
    const account = new OnlineAccount({ url, publicKey, storage });
    assert.equal(account.configured, true, 'OnlineAccount reports the project as unconfigured.');
    await account.login(credentials);
    return { account, storage };
};

const check = async (name, run) => {
    const started = performance.now();
    const durationMs = () => Math.round(performance.now() - started);
    try {
        const detail = await run();
        results.push({ name, status: 'pass', durationMs: durationMs(), detail: detail ?? null });
        console.log(`pass  ${name}`);
    } catch (error) {
        failures += 1;
        results.push({ name, status: 'fail', durationMs: durationMs(), detail: error.message });
        console.error(`FAIL  ${name}: ${error.message}`);
    }
};

let primary;
let secondary;
try {
    const credentialsA = verificationCredentials('A');
    const credentialsB = verificationCredentials('B');
    primary = await enterAccount(credentialsA);
    secondary = await enterAccount(credentialsB);
    assert.notEqual(primary.account.accountId, secondary.account.accountId, 'Use two distinct test accounts.');
    for (const { account } of [primary, secondary]) {
        for (const episode of [1, 2])
            assert.equal(
                await account.loadCheckpoint(episode),
                null,
                'Use dedicated test accounts with empty checkpoint slots.'
            );
    }
} catch (error) {
    const reason = error.message;
    console.error(`BLOCKED  ${reason}`);
    report.blocked = reason;
    await writeReport();
    await Promise.allSettled([primary?.account.signOut(), secondary?.account.signOut()]);
    process.exit(1);
}

console.log('pass  two existing test accounts hold live sessions and have empty checkpoint slots');

const marker = randomUUID();
const episodeOne = episodeSave(1, marker);
const episodeTwo = episodeSave(2, marker);

await check('the publishable key alone cannot read player_checkpoints', async () => {
    const { status, body } = await restRequest('/rest/v1/player_checkpoints?select=user_id,episode', publicKey);
    if (status === 200) assert.deepEqual(JSON.parse(body), [], 'An unauthenticated read returned rows.');
    return `status ${status}`;
});

await check('a signed-in account saves and reads back its own Episode 1 checkpoint', async () => {
    await primary.account.saveCheckpoint(1, episodeOne);
    assert.deepEqual(await primary.account.loadCheckpoint(1), episodeOne);
});

await check('Episode 2 is stored independently of Episode 1', async () => {
    await primary.account.saveCheckpoint(2, episodeTwo);
    assert.deepEqual(await primary.account.loadCheckpoint(2), episodeTwo);
    assert.deepEqual(await primary.account.loadCheckpoint(1), episodeOne);
});

await check('a new client restores the stored session and loads the same snapshot', async () => {
    const restored = new OnlineAccount({ url, publicKey, storage: primary.storage });
    assert.equal(await restored.restore(), true, 'Session restore failed.');
    assert.deepEqual(await restored.loadCheckpoint(1), episodeOne);
});

await check('a second account cannot read the first account rows', async () => {
    const { status, body } = await restRequest(
        '/rest/v1/player_checkpoints?select=user_id,episode,snapshot',
        accessToken(secondary.storage)
    );
    assert.equal(status, 200, `Reading own rows returned ${status}.`);
    assert.deepEqual(JSON.parse(body), [], 'The second account saw rows it does not own.');
    assert.equal(await secondary.account.loadCheckpoint(1), null);
});

await check('the save function rejects a mismatched format version', async () => {
    const { status } = await restRequest('/rest/v1/rpc/save_player_checkpoint', accessToken(primary.storage), {
        method: 'POST',
        body: JSON.stringify({ p_episode: 1, p_format_version: 1, p_snapshot: { version: 1 } })
    });
    assert.ok(status >= 400, `A mismatched format version returned ${status}.`);
    return `status ${status}`;
});

await check('the save function rejects snapshots over 60,000 bytes', async () => {
    const { status } = await restRequest('/rest/v1/rpc/save_player_checkpoint', accessToken(primary.storage), {
        method: 'POST',
        body: JSON.stringify({
            p_episode: 1,
            p_format_version: 5,
            p_snapshot: { version: 5, state: { padding: 'x'.repeat(70_000) } }
        })
    });
    assert.ok(status >= 400, `An oversized snapshot returned ${status}.`);
    return `status ${status}`;
});

await check('deleting a checkpoint removes it for that account only', async () => {
    await primary.account.deleteCheckpoint(1);
    assert.equal(await primary.account.loadCheckpoint(1), null);
    assert.deepEqual(await primary.account.loadCheckpoint(2), episodeTwo);
    await primary.account.deleteCheckpoint(2);
    assert.equal(await primary.account.loadCheckpoint(2), null);
});

await check('signing out clears the stored session', async () => {
    await primary.account.signOut();
    assert.equal(primary.account.signedIn, false);
    assert.equal(primary.storage.getItem(SESSION_KEY), null);
});

await secondary.account.signOut().catch(() => undefined);
await writeReport();
console.log(failures ? `\n${failures} check(s) failed.` : '\nAll checks passed.');
process.exitCode = failures ? 1 : 0;
