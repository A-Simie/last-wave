import { Client } from '@colyseus/sdk';
import type { Room } from '@colyseus/sdk';

import type { HospitalRun } from '../../server/HospitalRun';
import { FLOOR_COUNT } from '../episodes/episode-02/hospitalFloors';
import type { WardAction } from '../episodes/episode-02/pairLayout';

import type { PhoneMessageType } from './HospitalPhone';

export type WardView = ReturnType<HospitalRun['view']>;
export class HospitalSession {
    private room: Room | null = null;
    private disposed = false;
    private generation = 0;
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

    async connect(code = '', reconnectOnly = false) {
        const generation = ++this.generation;
        this.movementTrail = [];
        this.lastMovement = null;
        const endpoint =
            import.meta.env.VITE_MULTIPLAYER_URL ||
            `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.hostname}:2567`;
        const client = new Client(endpoint);
        this.status = 'Finding another survivor…';
        this.onChange?.();
        let room: Room;
        let token: string | null = null;
        try {
            token = sessionStorage.getItem('last-wave.ward-reconnection');
        } catch {
            /* Storage is optional. */
        }
        try {
            if (token) {
                try {
                    room = await client.reconnect(token);
                } catch {
                    if (reconnectOnly)
                        throw new Error(
                            'The live ward expired. Reload to begin a new investigation. Your local checkpoint is unchanged.'
                        );
                    room = await client.joinOrCreate('hospital', { code });
                }
            } else {
                if (reconnectOnly)
                    throw new Error('No reconnection token is available. Reload to begin a new investigation.');
                room = await client.joinOrCreate('hospital', { code });
            }
            if (this.disposed || generation !== this.generation) {
                void room.leave();
                return;
            }
            this.room = room;
            room.reconnection.enabled = false;
            try {
                sessionStorage.setItem('last-wave.ward-reconnection', room.reconnectionToken);
            } catch {
                /* Storage is optional. */
            }
            let incompatible = false;
            const protocolMessage =
                'The hospital server is running an older version. Restart pnpm server, then reconnect.';
            room.onMessage<WardView>('ward', (view) => {
                if (
                    !Number.isInteger(view.floorCount) ||
                    view.floorCount < 1 ||
                    view.floorCount > FLOOR_COUNT ||
                    !Number.isInteger(view.self?.floor) ||
                    view.self.floor < 0 ||
                    view.self.floor >= view.floorCount ||
                    !Array.isArray(view.self.explored)
                ) {
                    incompatible = true;
                    this.status = protocolMessage;
                    this.closePhone();
                    this.onChange?.();
                    return;
                }
                if (this.view && this.view.self.floor !== view.self.floor) {
                    this.movementTrail = [];
                    this.lastMovement = null;
                }
                this.view = view;
                this.status = view.partnerOnline ? 'Another heartbeat detected' : 'Your partner has not arrived';
                this.onChange?.();
            });
            room.onDrop(() => {
                this.closePhone();
                this.status = 'Connection interrupted. Reconnect within two minutes.';
                this.onChange?.();
            });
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
                room.onMessage(type, (data: unknown) => this.onPhone?.(type, data));
            room.onLeave(() => {
                this.closePhone();
                this.status = 'Connection lost. Reconnect within two minutes to retain your investigation.';
                this.onChange?.();
            });
            room.onError(() => {
                this.closePhone();
                this.status = 'Ward connection interrupted. Use Reconnect.';
                this.onChange?.();
            });
            await new Promise<void>((resolve, reject) => {
                if (incompatible) {
                    reject(new Error(protocolMessage));
                    return;
                }
                if (this.view && !reconnectOnly) {
                    resolve();
                    return;
                }
                const timeout = setTimeout(
                    () => reject(new Error('The ward did not respond. Try reconnecting.')),
                    15000
                );
                const cancel = room.onMessage<WardView>('ward', () => {
                    clearTimeout(timeout);
                    cancel();
                    if (incompatible) reject(new Error(protocolMessage));
                    else resolve();
                });
            });
        } catch (error) {
            this.status = error instanceof Error ? error.message : 'The ward is unavailable.';
            this.onChange?.();
            throw error;
        }
    }

    move(position: readonly [number, number, number], heading: number, active: boolean) {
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
        if (this.room?.connection.isOpen) {
            this.flushMovement();
            this.room.send('action', { action, value });
        }
    }
    explore(id: string) {
        if (!this.room?.connection.isOpen) return;
        this.flushMovement();
        this.room.send('explore', id);
    }
    radio(key: string) {
        if (this.room?.connection.isOpen) this.room.send('radio', key);
    }
    sendPhone(type: PhoneMessageType, data: unknown) {
        if (this.room?.connection.isOpen) {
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
        if (this.room) this.room.reconnection.enabled = false;
        this.room?.connection.close();
        this.room = null;
        await this.connect('', true);
    }
    destroy() {
        this.disposed = true;
        this.movementTrail = [];
        this.lastMovement = null;
        this.generation++;
        void this.room?.leave();
        this.room = null;
        this.onChange = null;
        this.onReply = null;
        this.onExploration = null;
        this.onRadio = null;
        this.onCorrection = null;
        this.onPhone = null;
    }
}
