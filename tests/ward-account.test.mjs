import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { test } from 'node:test';

import { Client, ErrorCode } from '@colyseus/sdk';

test(
    'real Colyseus room requires a verified account and preserves recovery ownership',
    { timeout: 30000 },
    async (t) => {
        const accounts = new Map([
            ['Bearer token-a', 'player-a'],
            ['Bearer token-b', 'player-b']
        ]);
        const provider = createServer((req, res) => {
            const accountId = accounts.get(req.headers.authorization);
            const authorized =
                req.url === '/auth/v1/user' && req.headers.apikey === 'test-publishable-key' && accountId;
            res.writeHead(authorized ? 200 : 401, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify(authorized ? { id: accountId } : { error: 'rejected' }));
        });
        provider.listen(0, '127.0.0.1');
        await once(provider, 'listening');
        t.after(() => new Promise((resolve) => provider.close(resolve)));
        const server = spawn(process.execPath, ['server/index.mjs'], {
            env: {
                ...process.env,
                PORT: '0',
                HOST: '127.0.0.1',
                ALLOWED_ORIGIN: '',
                WARD_API_URL: '',
                SUPABASE_URL: `http://127.0.0.1:${provider.address().port}`,
                SUPABASE_ANON_KEY: 'test-publishable-key'
            },
            stdio: ['ignore', 'pipe', 'pipe'],
            windowsHide: true
        });
        t.after(async () => {
            if (server.exitCode !== null || server.signalCode !== null) return;
            const exited = once(server, 'exit');
            server.kill();
            await exited;
        });
        let output = '';
        server.stderr.on('data', (chunk) => {
            output += chunk;
        });
        const port = await new Promise((resolve, reject) => {
            server.stdout.on('data', (chunk) => {
                output += chunk;
                const found = /Last Wave hospital listening on (\d+)/.exec(output);
                if (found) resolve(found[1]);
            });
            server.once('error', reject);
            server.once('exit', (code) => reject(new Error(`Ward server exited ${code}\n${output}`)));
        });
        const endpoint = `http://127.0.0.1:${port}`;
        const client = (token) => new Client(endpoint, token ? { headers: { Authorization: `Bearer ${token}` } } : {});
        await assert.rejects(client().joinOrCreate('hospital'), { code: 401 });
        await assert.rejects(client('invalid-token').joinOrCreate('hospital'), { code: 401 });

        const a = await client('token-a').joinOrCreate('hospital');
        a.reconnection.enabled = false;
        a.onMessage('*', () => undefined);
        const b = await client('token-b').joinOrCreate('hospital');
        b.reconnection.enabled = false;
        b.onMessage('*', () => undefined);
        assert.equal(a.roomId, b.roomId);
        const dropped = new Promise((resolve) => {
            b.onMessage('ward', (view) => {
                if (!view.partnerOnline) resolve();
            });
        });
        const token = a.reconnectionToken;
        a.connection.close();
        await dropped;
        await assert.rejects(client().reconnect(token), { code: 401 });
        await assert.rejects(client('token-b').reconnect(token), { code: ErrorCode.MATCHMAKE_EXPIRED });
        const restored = await client('token-a').reconnect(token);
        restored.reconnection.enabled = false;
        restored.onMessage('*', () => undefined);
        assert.equal(restored.sessionId, a.sessionId);
        await Promise.allSettled([restored.leave(), b.leave()]);
    }
);
