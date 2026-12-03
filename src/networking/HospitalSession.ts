import { Client, ErrorCode, MatchMakeError } from '@colyseus/sdk';
import type { Room } from '@colyseus/sdk';

import type { HospitalRun } from '../../server/HospitalRun';
import { FLOOR_COUNT } from '../episodes/episode-02/hospitalFloors';
import type { WardAction } from '../episodes/episode-02/pairLayout';

import type { PhoneMessageType } from './HospitalPhone';

export type WardView = ReturnType<HospitalRun['view']>;
const RECONNECTION_KEY = 'last-wave.ward-reconnection';
const WARD_EXPIRED = 'This live ward has ended. Reload to find another survivor.';
const wardExpired = (error: unknown) =>
    error instanceof MatchMakeError &&
    ((error.code === ErrorCode.MATCHMAKE_INVALID_ROOM_ID && /^room .+ has been disposed\.$/i.test(error.message)) ||
        (error.code === ErrorCode.MATCHMAKE_EXPIRED &&
            /^reconnection token invalid or expired\.$/i.test(error.message)));
const connectionError = (error: unknown, fallback: string) =>
    new Error(
        error instanceof MatchMakeError && error.code === 403
            ? 'This game address is blocked by the ward. Open the approved game URL and try again.'
            : error instanceof MatchMakeError && error.code === 401
              ? 'Your account could not be verified. Sign in again and try the ward.'
              : fallback,
        { cause: error }
    );

export class HospitalSession {
    private readonly authorize: () => Promise<{ accountId: string; accessToken: string }>;
    private room: Room | null = null;
    private disposed = false;
    private attempt: AbortController | null = null;
    private socketReady = false;
    private token: string | null = null;
    private recoveryKey: string | null = null;
    private movementTrail: [number, number, number][] = [];
    private lastMovement: { position: [number, number, number]; heading: number; active: boolean } | null = null;
    private lastMoveAt = 0;
    view: WardView | null = null;
    onChange: (() => void) | null = null;
    onExploration: ((floor: number, id: string) => void) | null = null;
    onReply: ((action: WardAction, text: string) => void) | null = null;
    onRadio: ((text: string) => void) | null = null;
    onCorrection: ((position: readonly [number, number, number]) => void) | null = null;
    onPhone: ((type: string, data: unknown) => void) | null = null;
    status = 'Not connected';

    constructor(authorize: () => Promise<{ accountId: string; accessToken: string }>) {
        this.authorize = authorize;
    }

    get connected() {
        return this.socketReady && !!this.room?.connection.isOpen;
    }

    get connecting() {
        return this.attempt !== null;
    }

    async connect(reconnectOnly = false) {
        if (this.disposed || this.connected || this.attempt) return;
        const attempt = new AbortController();
        const { signal } = attempt;
        this.attempt = attempt;
        const previous = this.room;
        this.room = null;
        previous?.connection.close();
        this.socketReady = false;
        this.movementTrail = [];
        this.lastMovement = null;
        const endpoint =
            import.meta.env.VITE_MULTIPLAYER_URL ||
            `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.hostname}:2567`;
        this.status = 'Verifying your account…';
        this.onChange?.();
        try {
            const { accountId, accessToken } = await this.authorize().catch(() => {
                throw new Error('We could not verify your account. Sign in again and try the ward.');
            });
            if (signal.aborted) return;
            const recoveryKey = `${RECONNECTION_KEY}:${encodeURIComponent(accountId)}`;
            if (recoveryKey !== this.recoveryKey) {
                this.recoveryKey = recoveryKey;
                this.token = null;
            }
            try {
                this.token ??= sessionStorage.getItem(recoveryKey);
            } catch {
                /* Storage is optional. */
            }
            this.status = this.token ? 'Rejoining your ward…' : 'Finding another survivor…';
            this.onChange?.();
            const client = new Client(endpoint, { headers: { Authorization: `Bearer ${accessToken}` } });
            let room: Room | undefined;
            if (this.token) {
                try {
                    room = await client.reconnect(this.token);
                } catch (error) {
                    if (signal.aborted) return;
                    if (!wardExpired(error))
                        throw connectionError(
                            error,
                            'The ward service is temporarily unreachable. Wait a moment, then try reconnecting.'
                        );
                    this.token = null;
                    try {
                        sessionStorage.removeItem(recoveryKey);
                    } catch {
                        /* Storage is optional. */
                    }
                    if (reconnectOnly) throw new Error(WARD_EXPIRED, { cause: error });
                    this.status = 'Finding another survivor…';
                    this.onChange?.();
                }
            }
            const resumed = !!room;
            if (!room) {
                if (reconnectOnly) throw new Error(WARD_EXPIRED);
                try {
                    room = await client.joinOrCreate('hospital');
                } catch (error) {
                    throw connectionError(error, 'Could not reach the ward. Check your connection and try again.');
                }
            }
            if (signal.aborted) {
                void room.leave();
                return;
            }
            this.room = room;
            room.reconnection.enabled = false;
            await this.waitForWard(room, resumed, signal);
        } catch (error) {
            if (signal.aborted) return;
            const failedRoom = this.room;
            this.room = null;
            this.socketReady = false;
            void failedRoom?.leave();
            this.status = error instanceof Error ? error.message : 'The ward is unavailable.';
            throw error;
        } finally {
            if (this.attempt === attempt) this.attempt = null;
            this.onChange?.();
        }
    }

    private waitForWard(room: Room, resumed: boolean, signal: AbortSignal) {
        return new Promise<void>((resolve, reject) => {
            const timeout = setTimeout(() => reject(new Error('The ward did not respond. Try again.')), 15000);
            const cancelled = () => finish();
            const finish = (error?: Error) => {
                clearTimeout(timeout);
                signal.removeEventListener('abort', cancelled);
                if (error) reject(error);
                else resolve();
            };
            signal.addEventListener('abort', cancelled, { once: true });
            room.onMessage<WardView>('ward', (view) => {
                if (this.room !== room) return;
                if (
                    !Number.isInteger(view?.floorCount) ||
                    view.floorCount < 1 ||
                    view.floorCount > FLOOR_COUNT ||
                    !Number.isInteger(view.self?.floor) ||
                    view.self.floor < 0 ||
                    view.self.floor >= view.floorCount ||
                    !Array.isArray(view.self.explored) ||
                    typeof view.partnerOnline !== 'boolean'
                ) {
                    finish(new Error('The ward sent incompatible data. Reload the game and try again.'));
                    return;
                }
                clearTimeout(timeout);
                if (this.view?.self.floor !== view.self.floor) {
                    this.movementTrail = [];
                    this.lastMovement = null;
                }
                this.socketReady = true;
                this.view = view;
                if (resumed || view.partnerOnline) {
                    if (this.token !== room.reconnectionToken) {
                        this.token = room.reconnectionToken;
                        try {
                            if (this.recoveryKey) sessionStorage.setItem(this.recoveryKey, this.token);
                        } catch {
                            /* Storage is optional. */
                        }
                    }
                    finish();
                }
                this.status = view.partnerOnline
                    ? 'Connected to another survivor.'
                    : this.token === room.reconnectionToken
                      ? 'Your partner is offline.'
                      : 'Waiting for another survivor…';
                this.onChange?.();
            });
            const disconnected = () => {
                if (this.room !== room) return;
                this.socketReady = false;
                this.closePhone();
                this.status = 'Connection interrupted. Reconnect within two minutes.';
                finish(new Error('Connection interrupted. Try again.'));
                this.onChange?.();
            };
            room.onDrop(disconnected);
            room.onLeave(disconnected);
            room.onError(disconnected);
            room.onMessage<{ action: WardAction; text: string }>('reply', ({ action, text }) =>
                this.onReply?.(action, text)
            );
            room.onMessage<{ from: string; text: string }>('radio', ({ from, text }) =>
                this.onRadio?.(`Unknown survivor: “${text}” · ${from}`)
            );
            room.onMessage<[number, number, number]>('correction', (position) => {
                this.movementTrail = [];
                this.lastMovement = null;
                this.onCorrection?.(position);
            });
            room.onMessage<{ floor: number; id: string }>('explored', (data) =>
                this.onExploration?.(data.floor, data.id)
            );
            for (const type of ['phone-state', 'phone-ice', 'phone-signal', 'phone-text'])
                room.onMessage(type, (data: unknown) => {
                    if (this.room === room) this.onPhone?.(type, data);
                });
        });
    }

    move(position: readonly [number, number, number], heading: number, active: boolean) {
        if (!this.connected) return;
        const point: [number, number, number] = [...position];
        const changed = this.lastMovement?.active !== active;
        const last = this.movementTrail.at(-1);
        if (!last || Math.hypot(point[0] - last[0], point[1] - last[1], point[2] - last[2]) > 0.00001)
            this.movementTrail.push(point);
        this.lastMovement = { position: point, heading, active };
        if (changed || performance.now() - this.lastMoveAt >= 100 || this.movementTrail.length >= 32)
            this.flushMovement();
    }
    private flushMovement() {
        if (!this.room?.connection.isOpen || !this.lastMovement) return;
        this.room.send('move', {
            ...this.lastMovement,
            trail: this.movementTrail.length ? this.movementTrail : [this.lastMovement.position]
        });
        this.movementTrail = [];
        this.lastMoveAt = performance.now();
    }
    act(action: WardAction, value?: string) {
        if (this.room && this.connected) {
            this.flushMovement();
            this.room.send('action', { action, value });
        }
    }
    explore(id: string) {
        if (!this.room || !this.connected) return;
        this.flushMovement();
        this.room.send('explore', id);
    }
    radio(key: string) {
        if (this.room && this.connected) this.room.send('radio', key);
    }
    sendPhone(type: PhoneMessageType, data: unknown) {
        if (this.room && this.connected) {
            if (type === 'phone-use') this.flushMovement();
            this.room.send(type, data);
        }
    }
    private closePhone() {
        this.onPhone?.('phone-state', {
            available: false,
            localAtPhone: false,
            partnerAtPhone: false,
            role: this.view?.self.role ?? '017'
        });
    }
    async reconnect() {
        await this.connect(true);
    }
    destroy() {
        this.disposed = true;
        this.movementTrail = [];
        this.lastMovement = null;
        this.attempt?.abort();
        const room = this.room;
        this.room = null;
        this.socketReady = false;
        void room?.leave();
        this.onChange = null;
        this.onReply = null;
        this.onExploration = null;
        this.onRadio = null;
        this.onCorrection = null;
        this.onPhone = null;
    }
}
