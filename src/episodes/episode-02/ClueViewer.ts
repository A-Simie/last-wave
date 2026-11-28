import type { ClueDefinition } from './hospital.ts';

export type ClueViewState = {
    readonly clue: ClueDefinition;
    /** True when the clue was already in the casebook (re-opened from the world). */
    readonly revisit: boolean;
};

/**
 * Presentation state for the readable clue discovery view. The panel renders it, the scene opens it, and the
 * game pauses movement while it is open. Closing always returns control at once.
 */
export class ClueViewer {
    onStateChange: ((state: ClueViewState | null) => void) | null = null;
    private current: ClueViewState | null = null;

    get state() {
        return this.current;
    }

    show(clue: ClueDefinition, revisit = false) {
        this.current = { clue, revisit };
        this.onStateChange?.(this.current);
    }

    close() {
        if (!this.current) return;
        this.current = null;
        this.onStateChange?.(null);
    }

    destroy() {
        this.current = null;
        this.onStateChange = null;
    }
}
