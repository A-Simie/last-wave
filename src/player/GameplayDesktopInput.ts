import { KeyboardMouseSource } from 'playcanvas';

const { keyCode } = KeyboardMouseSource;
const controls = new Map<string, number>([
    ['KeyW', keyCode.W],
    ['KeyA', keyCode.A],
    ['KeyS', keyCode.S],
    ['KeyD', keyCode.D],
    ['ArrowUp', keyCode.UP],
    ['ArrowDown', keyCode.DOWN],
    ['ArrowLeft', keyCode.LEFT],
    ['ArrowRight', keyCode.RIGHT],
    ['Space', keyCode.SPACE],
    ['ShiftLeft', keyCode.SHIFT],
    ['ShiftRight', keyCode.SHIFT],
    ['ControlLeft', keyCode.CTRL],
    ['ControlRight', keyCode.CTRL]
]);
const controlIndices = new Set(controls.values());

export class GameplayDesktopInput extends KeyboardMouseSource {
    private surface: HTMLElement | null = null;
    private events: AbortController | null = null;
    private enabled = true;
    private readonly held = new Set<string>();
    private readonly current = new Set<number>();
    private readonly previous = new Set<number>();

    constructor() {
        super({ pointerLock: true });
    }

    override attach(element: HTMLElement) {
        super.attach(element);
        this.surface = element;
        this.events = new AbortController();
        const options = { signal: this.events.signal };
        window.addEventListener('keydown', this.keyDown, options);
        window.addEventListener('keyup', (event) => this.held.delete(event.code), options);
        window.addEventListener('blur', () => this.held.clear(), options);
        element.addEventListener('blur', () => this.held.clear(), options);
    }

    override detach() {
        this.events?.abort();
        this.events = null;
        this.surface = null;
        this.held.clear();
        this.previous.clear();
        super.detach();
    }

    setEnabled(enabled: boolean) {
        this.enabled = enabled;
        if (!enabled) this.held.clear();
    }

    private readonly keyDown = (event: KeyboardEvent) => {
        if (
            !this.enabled ||
            document.hidden ||
            (document.activeElement !== this.surface && document.pointerLockElement !== this.surface) ||
            !controls.has(event.code) ||
            event.altKey ||
            event.metaKey ||
            (event.ctrlKey && event.code !== 'ControlLeft' && event.code !== 'ControlRight') ||
            (event.target instanceof Element &&
                event.target.closest('dialog, input, textarea, select, [contenteditable]'))
        )
            return;
        if (!event.ctrlKey && (event.code === 'Space' || event.code.startsWith('Arrow'))) event.preventDefault();
        if (!event.repeat) this.held.add(event.code);
    };

    override read() {
        const input = super.read();
        this.current.clear();
        for (const code of this.held) this.current.add(controls.get(code)!);
        for (const index of controlIndices) {
            const pressed = this.current.has(index);
            input.key[index] = Number(pressed) - Number(this.previous.has(index));
            if (pressed) this.previous.add(index);
            else this.previous.delete(index);
        }
        return input;
    }
}
