import { createServer } from 'node:http';

import { ErrorCode, Room, Server, ServerError, matchMaker } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';

import { HospitalRun } from './HospitalRun.ts';
import { WardAccount } from './WardAccount.mjs';
import { WardApi } from './WardApi.mjs';

const api = new WardApi();
const accounts = new WardAccount();

const actions = new Set([
    'band',
    'file',
    'notice',
    'tags',
    'fuses',
    'recording',
    'phone',
    'gate',
    'stairs',
    'machine',
    'exit'
]);
export class HospitalRoom extends Room {
    maxClients = 2;
    run = new HospitalRun(process.env.HOSPITAL_FLOOR_COUNT ? Number(process.env.HOSPITAL_FLOOR_COUNT) : undefined);
    limits = new Map();
    phoneStates = new Map();
    recoveringAccounts = new Map();
    revision = 0;
    checkpoint = null;

    static onAuth(token) {
        return accounts.verify(token);
    }

    recoveryOwner(token) {
        return (
            this.recoveringAccounts.get(token) ??
            this.clients.find((client) => client.reconnectionToken === token)?.auth?.accountId
        );
    }

    onCreate() {
        this.checkpoint = api.publisher(this.roomId);
        this.onMessage('move', (client, data) => {
            if (!this.rate(client, 'move', 35)) return;
            if (!this.run.move(client.sessionId, data, Date.now()))
                client.send('correction', this.run.patients.get(client.sessionId)?.position);
        });
        this.onMessage('action', (client, data) => {
            if (!this.rate(client, 'action', 5) || !data || !actions.has(data.action)) return;
            const text = this.run.action(client.sessionId, data.action, data.value, Date.now());
            this.sync();
            client.send('reply', { action: data.action, text });
            this.persist();
        });
        this.onMessage('phone-use', (client, data) => {
            if (!this.rate(client, 'phone-use', 5) || typeof data?.open !== 'boolean') return;
            this.run.usePhone(client.sessionId, data.open, Date.now());
            this.phoneStates.delete(client.sessionId);
            this.sync();
        });
        this.onMessage('phone-ice', async (client, data) => {
            const requestId = data?.requestId;
            if (
                !this.rate(client, 'phone-ice', 3) ||
                (requestId !== undefined && (!Number.isSafeInteger(requestId) || requestId < 1)) ||
                !this.run.phoneState(client.sessionId, Date.now()).localAtPhone
            )
                return;
            const ice = await api.ice(this.roomId, client.sessionId);
            if (
                this.run.patients.has(client.sessionId) &&
                this.run.phoneState(client.sessionId, Date.now()).localAtPhone
            )
                client.send('phone-ice', { ...ice, ...(requestId === undefined ? {} : { requestId }) });
        });
        this.onMessage('phone-signal', (client, data) => {
            if (!this.rate(client, 'phone-signal', 40)) return;
            const peerId = this.run.phonePeer(client.sessionId, Date.now());
            const signal = readSignal(data);
            if (!peerId || !signal) return;
            this.clients
                .find((p) => p.sessionId === peerId)
                ?.send('phone-signal', { from: this.run.patients.get(client.sessionId).role, signal });
        });
        this.onMessage('phone-text', (client, text) => {
            if (
                !this.rate(client, 'phone-text', 3) ||
                typeof text !== 'string' ||
                !text.trim() ||
                text.length > 400 ||
                !this.run.phonePeer(client.sessionId, Date.now())
            )
                return;
            this.broadcast('phone-text', { from: this.run.patients.get(client.sessionId).role, text: text.trim() });
        });
        this.onMessage('explore', (client, id) => {
            if (!this.rate(client, 'explore', 3) || typeof id !== 'string' || id.length > 32) return;
            const result = this.run.explore(client.sessionId, id, Date.now());
            if (!result) return;
            this.sync();
            client.send('explored', result);
            this.persist();
        });
        this.onMessage('phone-share', (client, kind) => {
            if (!this.rate(client, 'phone-share', 2) || !['load-chart', 'transfer-strip'].includes(kind)) return;
            const packet = this.run.sharePhoneEvidence(client.sessionId, kind, Date.now());
            if (!packet) return;
            this.broadcast('phone-text', packet);
            this.sync();
            this.persist();
        });
        this.onMessage('radio', (client, key) => {
            if (!this.rate(client, 'radio', 1) || !['here', 'ready', 'wait', 'stranger'].includes(key)) return;
            const p = this.run.patients.get(client.sessionId);
            if (!p?.gate || !this.run.revealed) return;
            const text = {
                here: 'I am in the surge room.',
                ready: 'Ready at my station. On your signal.',
                wait: 'Wait. I need a moment.',
                stranger: 'Do I know you? Your voice feels familiar.'
            }[key];
            this.broadcast('radio', { from: p.role, text });
        });
        this.setSimulationInterval((ms) => {
            const wasUnlocked = this.run.unlocked;
            this.run.tick(ms / 1000, Date.now());
            if (this.run.unlocked !== wasUnlocked) this.persist();
            this.sync();
        }, 100);
    }

    rate(client, type, limit) {
        const key = `${client.sessionId}:${type}`,
            now = Date.now();
        let window = this.limits.get(key);
        if (!window || now - window.at >= 1000) {
            window = { at: now, count: 0 };
            this.limits.set(key, window);
        }
        return ++window.count <= limit;
    }

    onJoin(client) {
        this.run.join(client.sessionId, Date.now());
        if (this.run.patients.size === this.maxClients) void this.lock();
        this.phoneStates.delete(client.sessionId);
        this.sync();
        this.persist();
    }
    sync() {
        for (const client of this.clients) {
            if (!this.run.patients.has(client.sessionId)) continue;
            client.send('ward', this.run.view(client.sessionId));
            const phone = this.run.phoneState(client.sessionId, Date.now()),
                key = JSON.stringify(phone);
            if (this.phoneStates.get(client.sessionId) !== key) {
                this.phoneStates.set(client.sessionId, key);
                client.send('phone-state', phone);
            }
        }
    }
    persist() {
        this.checkpoint?.publish(++this.revision, {
            version: 1,
            code: '',
            participants: [...this.run.patients].map(([id, p]) => ({
                id,
                ...p,
                phone: false,
                active: false,
                armed: false
            })),
            unlocked: this.run.unlocked,
            escaped: this.run.escaped
        });
    }
    async onDrop(client) {
        if (this.run.patients.size < this.maxClients) {
            this.onLeave(client);
            return;
        }
        this.run.disconnect(client.sessionId);
        this.persist();
        this.phoneStates.delete(client.sessionId);
        this.sync();
        const recoveryToken = client.reconnectionToken;
        this.recoveringAccounts.set(recoveryToken, client.auth.accountId);
        try {
            await this.allowReconnection(client, 120);
            const p = this.run.patients.get(client.sessionId);
            p.online = true;
            p.lastSeen = Date.now();
            this.phoneStates.delete(client.sessionId);
            this.sync();
        } catch {
            await this.disconnect();
        } finally {
            this.recoveringAccounts.delete(recoveryToken);
        }
    }
    onLeave(client) {
        if (!this.run.patients.has(client.sessionId)) return;
        this.phoneStates.delete(client.sessionId);
        for (const key of this.limits.keys()) if (key.startsWith(`${client.sessionId}:`)) this.limits.delete(key);
        if (this.run.patients.size < this.maxClients) {
            this.run.patients.delete(client.sessionId);
            return;
        }
        this.run.disconnect(client.sessionId);
        this.sync();
        void this.disconnect();
    }
    async onDispose() {
        await this.checkpoint?.finish();
    }
}

const readSignal = (data) => {
    if (!data || typeof data !== 'object') return null;
    if (data.type === 'ready' && typeof data.ready === 'boolean') return { type: 'ready', ready: data.ready };
    if (data.type === 'hangup') return { type: 'hangup' };
    if (
        ['offer', 'answer'].includes(data.type) &&
        data.sdp?.type === data.type &&
        typeof data.sdp.sdp === 'string' &&
        data.sdp.sdp.length <= 32768
    )
        return { type: data.type, sdp: { type: data.type, sdp: data.sdp.sdp } };
    if (
        data.type === 'ice' &&
        typeof data.candidate?.candidate === 'string' &&
        data.candidate.candidate.length <= 4096
    ) {
        const c = data.candidate;
        return {
            type: 'ice',
            candidate: {
                candidate: c.candidate,
                sdpMid: typeof c.sdpMid === 'string' ? c.sdpMid : null,
                sdpMLineIndex: Number.isInteger(c.sdpMLineIndex) ? c.sdpMLineIndex : null,
                ...(typeof c.usernameFragment === 'string' ? { usernameFragment: c.usernameFragment } : {})
            }
        };
    }
    return null;
};

const port = Number(process.env.PORT ?? 2567);
const allowedOrigins = new Set(
    (process.env.ALLOWED_ORIGIN ?? '')
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean)
        .map((value) => {
            const url = new URL(value);
            if (!['http:', 'https:'].includes(url.protocol) || url.href !== `${url.origin}/`)
                throw new Error('ALLOWED_ORIGIN must list exact HTTP or HTTPS game origins.');
            return url.origin;
        })
);
const allowsOrigin = (origin) => !allowedOrigins.size || allowedOrigins.has(origin);
const http = createServer();
const transport = new WebSocketTransport({
    server: http,
    maxPayload: 65536,
    verifyClient: ({ origin }) => allowsOrigin(origin)
});
const server = new Server({ transport, greet: false });
server.define('hospital', HospitalRoom);
const invokeMatchmaking = matchMaker.controller.invokeMethod.bind(matchMaker.controller);
matchMaker.controller.invokeMethod = async (method, name, options, context) => {
    if (method === 'reconnect') {
        const { accountId } = await accounts.verify(context?.token);
        const room = await matchMaker.driver.findOne({ roomId: name });
        if (room) {
            const token = options?.reconnectionToken;
            const owner =
                typeof token === 'string' && token
                    ? await matchMaker.remoteRoomCall(name, 'recoveryOwner', [token])
                    : null;
            if (owner !== accountId)
                throw new ServerError(ErrorCode.MATCHMAKE_EXPIRED, 'reconnection token invalid or expired.');
        }
    }
    return invokeMatchmaking(method, name, options, context);
};
await server.listen(port, process.env.HOST ?? '0.0.0.0');

// Answer /health here and delegate every other request to Colyseus. Both handlers writing to
// the same response raises ERR_HTTP_HEADERS_SENT, so ours replaces them and forwards instead.
const colyseusRequestHandlers = http.listeners('request');
http.removeAllListeners('request');
http.on('request', (req, res) => {
    if (req.url === '/health') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end('{"status":"ok"}');
        return;
    }
    if (req.method === 'POST' && req.url?.startsWith('/matchmake/') && !allowsOrigin(req.headers.origin)) {
        const origin = req.headers.origin;
        res.writeHead(403, {
            'Content-Type': 'application/json',
            ...(origin && { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Credentials': 'true' }),
            Vary: 'Origin'
        });
        res.end(JSON.stringify({ code: 403, error: 'This game address is blocked by the ward.' }));
        return;
    }
    for (const handler of colyseusRequestHandlers) handler.call(http, req, res);
});
console.log(`Last Wave hospital listening on ${http.address().port}`);
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => void server.gracefullyShutdown());
