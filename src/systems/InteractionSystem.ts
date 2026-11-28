import type { Entity } from 'playcanvas';
import { Script, Vec3 } from 'playcanvas';

type InteractionAction =
    { readonly type: 'message'; readonly message: string } | { readonly type: 'callback'; readonly run: () => void };

export type Interactable = {
    readonly id: string;
    readonly label: string;
    readonly entity: Entity;
    readonly radius: number;
    readonly action: InteractionAction;
    readonly isAvailable?: () => boolean;
    readonly promptOffset?: readonly [number, number, number];
};

export type InteractionState = {
    readonly targetLabel: string | null;
    readonly message: string | null;
};

export class InteractionSystem extends Script {
    static scriptName = 'interactionSystem';

    player!: Entity;
    targets: readonly Interactable[] = [];
    onStateChange: ((state: InteractionState) => void) | null = null;
    onInteract: ((targetId: string) => void) | null = null;

    private target: Interactable | null = null;
    private message: string | null = null;
    private messageTime = 0;
    private suspended = false;
    private readonly distance = new Vec3();
    private readonly rayOptions = {
        filterCallback: (entity: Entity) => entity !== this.player && !!entity.rigidbody
    };

    get state(): InteractionState {
        return { targetLabel: this.target?.label ?? null, message: this.message };
    }

    getTargetPosition(out: Vec3): boolean {
        if (!this.target || this.suspended) return false;
        out.copy(this.target.entity.getPosition());
        const offset = this.target.promptOffset;
        if (offset) out.set(out.x + offset[0], out.y + offset[1], out.z + offset[2]);
        return true;
    }

    initialize() {
        this.on('destroy', () => {
            this.onStateChange = null;
            this.onInteract = null;
            this.targets = [];
        });
    }

    postUpdate(dt: number) {
        if (dt === 0 || this.suspended) return;
        const target = this.findTarget();
        let changed = target !== this.target;
        this.target = target;

        if (this.messageTime > 0) {
            this.messageTime = Math.max(0, this.messageTime - dt);
            if (this.messageTime === 0) {
                this.message = null;
                changed = true;
            }
        }

        if (changed) this.onStateChange?.(this.state);
    }

    interact() {
        if (!this.enabled || this.suspended || this.app.timeScale === 0) return;
        this.target = this.findTarget();
        const target = this.target;
        const action = target?.action;
        if (action?.type === 'message') {
            this.message = action.message;
            this.messageTime = 4;
        } else if (action?.type === 'callback') {
            action.run();
        }
        if (target) this.onInteract?.(target.id);
        this.onStateChange?.(this.state);
    }

    /** Shows a short HUD message (for example the result of a gated interaction). */
    say(message: string) {
        this.message = message;
        this.messageTime = 4;
        this.onStateChange?.(this.state);
    }

    setSuspended(suspended: boolean) {
        if (this.suspended === suspended) return;
        this.suspended = suspended;
        if (suspended) {
            this.target = null;
            this.message = null;
            this.messageTime = 0;
            this.onStateChange?.(this.state);
        }
    }

    private findTarget(): Interactable | null {
        if (!this.player.enabled) return null;
        const position = this.player.getPosition();
        let closest: Interactable | null = null;
        let closestDistance = Infinity;

        for (const target of this.targets) {
            if (!target.entity.enabled || target.isAvailable?.() === false) continue;
            const distance = this.distance.sub2(target.entity.getPosition(), position).lengthSq();
            if (distance > target.radius * target.radius || distance >= closestDistance) continue;

            const hit = this.app.systems.rigidbody!.raycastFirst(
                position,
                target.entity.getPosition(),
                this.rayOptions
            );
            if (hit && hit.entity !== target.entity) continue;
            closest = target;
            closestDistance = distance;
        }

        return closest;
    }
}
