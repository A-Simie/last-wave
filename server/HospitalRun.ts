import {
    FLOOR_COUNT,
    HOSPITAL_FLOORS,
    floorCodes,
    floorPhoneClue,
    floorTagLines,
    hospitalFloorNumber
} from '../src/episodes/episode-02/hospitalFloors.ts';
import {
    PAIR_EXPLORATION,
    PAIR_SPAWNS,
    ROLES,
    wingPoint,
    pairClearSegment,
    stationPoint
} from '../src/episodes/episode-02/pairLayout.ts';
import type { WardAction, WardRole } from '../src/episodes/episode-02/pairLayout.ts';
import type { PhoneEvidenceKind } from '../src/episodes/episode-02/phoneClues.ts';

type Position = [number, number, number];
export type Patient = {
    role: WardRole;
    floor: number;
    explored: string[];
    position: Position;
    heading: number;
    online: boolean;
    active: boolean;
    lastSeen: number;
    movementCredit: number;
    phone: boolean;
    chartReceived: boolean;
    releaseReceived: boolean;
    band: boolean;
    file: boolean;
    notice: boolean;
    tags: boolean;
    fuses: boolean;
    recording: boolean;
    gate: boolean;
    armed: boolean;
    cooldown: number;
};
export const FILE_CODES: Record<WardRole, string> = { '017': '314', '018': '241' };
export const FUSE_CODES: Record<WardRole, string> = { '017': '231', '018': '312' };
export const ISOLATION_CODES: Record<WardRole, string> = { '017': '432', '018': '124' };

/** Server-owned investigation, movement validation and simultaneous two-station release. */
export class HospitalRun {
    readonly floorCount: number;
    constructor(floorCount = FLOOR_COUNT) {
        if (!Number.isInteger(floorCount) || floorCount < 1 || floorCount > FLOOR_COUNT)
            throw new Error('Invalid hospital floor count.');
        this.floorCount = floorCount;
    }
    readonly patients = new Map<string, Patient>();
    surge = 0;
    unlocked = false;
    escaped = false;
    revealed = false;

    join(id: string, now: number) {
        if (this.patients.has(id)) return this.patients.get(id)!;
        const role = ROLES.find((r) => ![...this.patients.values()].some((p) => p.role === r));
        if (!role) throw new Error('This ward already has two patients.');
        const p: Patient = {
            role,
            floor: 0,
            explored: [],
            position: [...PAIR_SPAWNS[role]],
            heading: 0,
            online: true,
            active: false,
            lastSeen: now,
            movementCredit: 0.65,
            phone: false,
            chartReceived: false,
            releaseReceived: false,
            band: false,
            file: false,
            notice: false,
            tags: false,
            fuses: false,
            recording: false,
            gate: false,
            armed: false,
            cooldown: 0
        };
        this.patients.set(id, p);
        return p;
    }

    get gates() {
        return [...this.patients.values()].filter((p) => p.gate && p.floor === this.floorCount - 1).map((p) => p.role);
    }

    move(id: string, data: unknown, now: number) {
        const p = this.patients.get(id);
        if (!p || !data || typeof data !== 'object') return false;
        const d = data as { position?: unknown; heading?: unknown; active?: unknown; trail?: unknown };
        if (
            !Array.isArray(d.position) ||
            d.position.length !== 3 ||
            !d.position.every((n) => typeof n === 'number' && Number.isFinite(n)) ||
            typeof d.heading !== 'number' ||
            !Number.isFinite(d.heading)
        )
            return false;
        const pos = d.position as Position;
        const trail = d.trail === undefined ? [pos] : d.trail;
        if (!Array.isArray(trail) || trail.length < 1 || trail.length > 32) return false;
        if (
            !trail.every(
                (point) =>
                    Array.isArray(point) &&
                    point.length === 3 &&
                    point.every((n) => typeof n === 'number' && Number.isFinite(n)) &&
                    point[1] >= 0.9 &&
                    point[1] <= 3.5
            )
        )
            return false;
        const points = trail as Position[];
        if (points.at(-1)!.some((n, i) => Math.abs(n - pos[i]) > 0.00001)) return false;
        const allowance = Math.min(1.5, p.movementCredit + Math.max(0, (now - p.lastSeen) / 1000) * 9);
        let distance = 0;
        let previous = p.position;
        for (const point of points) {
            distance += Math.hypot(point[0] - previous[0], point[2] - previous[2]);
            if (
                distance > allowance ||
                !pairClearSegment(previous, point, p.floor === this.floorCount - 1 ? this.gates : [])
            )
                return false;
            previous = point;
        }
        p.position = [...pos];
        p.movementCredit = allowance - distance;
        p.heading = d.heading;
        p.lastSeen = now;
        p.active = d.active === true;
        if (!p.active || !this.near(p, 'machine')) p.armed = false;
        if (!this.near(p, 'phone')) p.phone = false;
        return true;
    }

    private near(p: Patient, action: WardAction) {
        const target = stationPoint(p.role, action, p.floor);
        return Math.hypot(p.position[0] - target[0], p.position[2] - target[2]) < (action === 'gate' ? 3 : 2.7);
    }

    action(id: string, action: WardAction, value: unknown, now: number): string {
        const p = this.patients.get(id);
        if (!p || !p.online || !p.active || now - p.lastSeen > 1500 || !this.near(p, action))
            return 'Move closer to the station.';
        switch (action) {
            case 'band':
                p.band = true;
                return 'The name is blank. Pair status: active.';
            case 'notice':
                p.notice = true;
                return 'Facilities: your load ratings were filed in the opposite ward. Use the corridor phone. The register you found belongs to the other patient.';
            case 'tags':
                p.tags = true;
                return floorTagLines(p.role, p.floor, this.floorCount).join(' / ');
            case 'file':
                if (!p.band) return 'The cabinet requires your patient number. Check your wristband.';
                if (value !== floorCodes(p.role, p.floor).file) {
                    if (now < p.cooldown) return 'The lock is resetting. Compare the toe tags.';
                    p.cooldown = now + 3000;
                    return 'Wrong sequence. The triangles beside the toe tags indicate the order.';
                }
                if (now < p.cooldown) return 'Wait for the cabinet lock to reset.';
                p.file = true;
                return `Floor ${hospitalFloorNumber(p.floor, this.floorCount)}: ${HOSPITAL_FLOORS[p.floor].record}`;
            case 'fuses':
                if (!p.file) return 'Restricted panel. The file contains the authorization strip.';
                if (!p.chartReceived)
                    return 'The load chart is in the other ward. Both of you must use your phones and pass the remote load register.';
                if (value !== floorCodes(p.role, p.floor).fuses) {
                    p.cooldown = now + 3000;
                    return 'Load rejected. Leave WARD LIGHTS off. Sort the three labelled fuse ratings from low to high.';
                }
                if (now < p.cooldown) return 'The panel is cooling down.';
                p.fuses = true;
                return 'Security restored. The isolation door still needs a transfer authorization.';
            case 'recording':
                if (!p.fuses) return 'No signal. Restore the security circuit in maintenance.';
                p.recording = true;
                return 'Transfer record recovered. Timestamp predates the wave. Service keycard acquired.';
            case 'phone':
                if (p.file) return 'The receiver cracks into life. Someone is breathing on the other line.';
                if (!p.band) return 'The line is dead. Check your wristband first.';
                if (!p.tags) return 'The line is dead. Inspect the procedure-room toe tags.';
                return 'The line is dead. Open the restricted file with the toe-tag sequence.';
            case 'gate':
                if (!p.band || !p.file || !p.fuses || !p.recording)
                    return 'Complete your investigation before leaving isolation.';
                if (!p.releaseReceived)
                    return 'The gate needs the authorization strip from the other patient’s Camera 04. Return to your phone and exchange the strips.';
                if (value !== floorCodes(p.role, p.floor).gate)
                    return 'Isolation sequence rejected. Read the strip passed by your partner, not the one you found.';
                p.gate = true;
                return p.floor === this.floorCount - 1
                    ? 'Isolation released. FIND YOUR PARTNER. Follow the amber conduit to the surge room.'
                    : 'Stair access authorized. Find your wing stairwell and descend to the next floor.';
            case 'stairs': {
                if (p.floor >= this.floorCount - 1)
                    return 'You are on the ground floor. Find your partner at the circuit door.';
                if (!p.gate || !p.releaseReceived)
                    return 'The stairwell is locked. Complete this floor and exchange authorizations.';
                const partner = [...this.patients.values()].find((other) => other !== p);
                if (!partner || (partner.floor === p.floor && !partner.releaseReceived))
                    return 'Pass your partner their authorization before descending. Do not leave them locked above.';
                p.floor++;
                p.position = [...PAIR_SPAWNS[p.role]];
                p.phone =
                    p.chartReceived =
                    p.releaseReceived =
                    p.file =
                    p.notice =
                    p.tags =
                    p.fuses =
                    p.recording =
                    p.gate =
                    p.armed =
                    p.active =
                        false;
                p.lastSeen = now;
                p.movementCredit = 0.65;
                p.cooldown = 0;
                return `You descend the sealed stairwell. FLOOR ${hospitalFloorNumber(p.floor, this.floorCount)}: ${HOSPITAL_FLOORS[p.floor].title}. Your partner remains in the other wing.`;
            }
            case 'machine':
                if (p.floor !== this.floorCount - 1) return 'The exit circuit is on the ground floor.';
                if (!p.gate) return 'Isolation authorization required.';
                if (
                    this.patients.size !== 2 ||
                    ![...this.patients.values()].every(
                        (other) => other.gate && other.online && other.floor === this.floorCount - 1
                    )
                )
                    return 'Find your partner. Two living operators are required.';
                p.armed = !p.armed;
                return p.armed
                    ? 'Contact latched. Stay at your machine. Your partner must latch the other station for six seconds.'
                    : 'Contact released.';
            case 'exit':
                if (!this.unlocked) return 'Two stations. Two patients. One continuous six-second surge.';
                this.escaped = true;
                return 'Neither face is familiar. You leave together anyway.';
        }
    }

    explore(id: string, roomId: unknown, now: number) {
        const p = this.patients.get(id);
        const room = PAIR_EXPLORATION.find((room) => room.id === roomId);
        if (!p || !room || !p.online || !p.active || now - p.lastSeen > 1500) return null;
        const target = wingPoint(p.role, room.x, room.z);
        if (
            Math.hypot(p.position[0] - target[0], p.position[2] - target[2]) > 2.7 ||
            !pairClearSegment(p.position, target, p.floor === this.floorCount - 1 ? this.gates : [])
        )
            return null;
        const key = `${p.floor}:${room.id}`;
        if (!p.explored.includes(key)) p.explored = [...p.explored, key];
        return { floor: p.floor, id: room.id };
    }

    usePhone(id: string, open: boolean, now: number) {
        const p = this.patients.get(id);
        if (!p) return false;
        p.phone =
            open &&
            p.band &&
            p.file &&
            p.online &&
            now - p.lastSeen < 1500 &&
            this.near(p, 'phone') &&
            pairClearSegment(
                p.position,
                stationPoint(p.role, 'phone', p.floor),
                p.floor === this.floorCount - 1 ? this.gates : []
            );
        return p.phone;
    }

    phonePeer(id: string, now: number): string | null {
        const self = this.patients.get(id);
        if (!self?.phone || !this.usePhone(id, true, now)) return null;
        for (const [otherId, p] of this.patients)
            if (otherId !== id && p.floor === self.floor && p.phone && this.usePhone(otherId, true, now))
                return otherId;
        return null;
    }

    sharePhoneEvidence(id: string, kind: PhoneEvidenceKind, now: number) {
        const p = this.patients.get(id),
            otherId = this.phonePeer(id, now);
        if (!p || !otherId || (kind === 'load-chart' ? !p.file : !p.recording)) return null;
        const other = this.patients.get(otherId)!;
        if (kind === 'load-chart') other.chartReceived = true;
        else other.releaseReceived = true;
        return { from: p.role, text: floorPhoneClue(p.role, p.floor, kind, this.floorCount), kind };
    }

    phoneState(id: string, now: number) {
        const p = this.patients.get(id)!;
        const partner = [...this.patients.values()].find((other) => other !== p);
        return {
            available: p.band && p.file,
            role: p.role,
            localAtPhone: p.phone && p.online && now - p.lastSeen < 1500 && this.near(p, 'phone'),
            partnerAtPhone:
                !!partner?.phone &&
                partner.floor === p.floor &&
                partner.online &&
                now - partner.lastSeen < 1500 &&
                this.near(partner, 'phone'),
            shareable: [
                ...(p.file ? ['load-chart' as const] : []),
                ...(p.recording ? ['transfer-strip' as const] : [])
            ],
            received: [
                ...(p.chartReceived ? ['load-chart' as const] : []),
                ...(p.releaseReceived ? ['transfer-strip' as const] : [])
            ]
        };
    }

    tick(dt: number, now: number) {
        const pair = [...this.patients.values()];
        for (const [id, p] of this.patients) if (p.phone) this.usePhone(id, true, now);
        const together =
            pair.length === 2 &&
            pair.every(
                (p) => p.floor === this.floorCount - 1 && p.gate && p.online && p.position[0] > 36 && p.position[0] < 60
            );
        this.revealed ||= together;
        const holding =
            together && pair.every((p) => p.armed && p.active && now - p.lastSeen < 1000 && this.near(p, 'machine'));
        if (!this.unlocked) {
            this.surge = holding ? Math.min(6, this.surge + Math.min(dt, 0.2)) : 0;
            this.unlocked = this.surge >= 6;
        }
    }

    disconnect(id: string) {
        const p = this.patients.get(id);
        if (p) {
            p.online = false;
            p.active = false;
            p.armed = false;
            p.phone = false;
        }
        this.surge = 0;
    }

    view(id: string) {
        const self = this.patients.get(id)!;
        const partner = [...this.patients.values()].find((p) => p !== self);
        const visible =
            self.floor === this.floorCount - 1 &&
            partner?.floor === self.floor &&
            self.gate &&
            partner?.gate &&
            self.position[0] > 36 &&
            self.position[0] < 60 &&
            partner.position[0] > 36 &&
            partner.position[0] < 60;
        return {
            floorCount: this.floorCount,
            self: { ...self, position: [...self.position], explored: [...self.explored] },
            partnerOnline: partner?.online ?? false,
            partner:
                visible && partner?.online
                    ? { position: partner.position, heading: partner.heading, role: partner.role }
                    : null,
            gates: self.floor === this.floorCount - 1 ? this.gates : [],
            surge: this.surge,
            unlocked: this.unlocked,
            escaped: this.escaped,
            revealed: this.revealed
        };
    }
}
