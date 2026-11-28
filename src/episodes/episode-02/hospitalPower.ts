/**
 * The South Ward breaker panel. Two circuits restore the story path (security, service door). The third,
 * ward lights, trips under load; it teaches observation without punishing the player, and never changes state.
 */
export type BreakerId = 'lights' | 'security' | 'door';
export type PoweredBreakerId = 'security' | 'door';
export type BreakerResult = 'restored' | 'already' | 'overload';

export const POWERED_BREAKERS: readonly PoweredBreakerId[] = ['security', 'door'];

export const BREAKER_LABELS: Record<BreakerId, string> = {
    lights: 'Ward lights',
    security: 'Security',
    door: 'Service door'
};

export const isPoweredBreakerList = (value: unknown): value is PoweredBreakerId[] =>
    Array.isArray(value) && value.every((id) => POWERED_BREAKERS.includes(id)) && new Set(value).size === value.length;

export class HospitalPower {
    onChange: (() => void) | null = null;
    private readonly powered = new Set<PoweredBreakerId>();

    constructor(initial: readonly PoweredBreakerId[] = []) {
        for (const id of initial) this.powered.add(id);
    }

    isOn(id: PoweredBreakerId): boolean {
        return this.powered.has(id);
    }

    get restored(): boolean {
        return POWERED_BREAKERS.every((id) => this.powered.has(id));
    }

    /** Powered circuits in canonical order, independent of flip order. */
    get snapshot(): PoweredBreakerId[] {
        return POWERED_BREAKERS.filter((id) => this.powered.has(id));
    }

    flip(id: BreakerId): BreakerResult {
        if (id === 'lights') return 'overload';
        if (this.powered.has(id)) return 'already';
        this.powered.add(id);
        this.onChange?.();
        return 'restored';
    }

    destroy() {
        this.onChange = null;
    }
}
