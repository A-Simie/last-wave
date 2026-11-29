import type { MapPoint, NavigationHint } from '../navigation/navigation';

export class MapPanel {
    private readonly radar = document.createElement('button');
    private readonly canvas = document.createElement('canvas');
    private readonly caption = document.createElement('span');
    private readonly root = document.createElement('dialog');
    private readonly large = document.createElement('canvas');
    private readonly events = new AbortController();
    private hint: NavigationHint | null = null;
    private center: MapPoint = [0, 0];
    private zoom = 1;
    private drag: { x: number; y: number; center: MapPoint } | null = null;
    private last = 0;

    constructor(onToggle: (open: boolean) => void) {
        this.radar.className = 'radar';
        this.radar.hidden = true;
        this.radar.setAttribute('aria-label', 'Open area map (M)');
        this.radar.setAttribute('aria-haspopup', 'dialog');
        this.canvas.width = this.canvas.height = 420;
        this.caption.className = 'radar-caption';
        this.radar.append(this.canvas, this.caption);
        this.root.className = 'map-panel';
        this.root.setAttribute('aria-labelledby', 'map-title');
        this.root.innerHTML = `<div class="modal-heading"><p class="eyebrow">Field navigation · Active floor</p><button type="button" data-close>Close · M</button></div><h2 id="map-title">Area map</h2><p data-map-objective></p><div class="map-tools"><button type="button" data-zoom="1.3" aria-label="Zoom in">+</button><button type="button" data-zoom="0.77" aria-label="Zoom out">−</button><button type="button" data-center>Recenter</button></div>`;
        this.large.width = 1200;
        this.large.height = 720;
        this.large.setAttribute('aria-label', 'North-up map. Drag to pan; use buttons or wheel to zoom.');
        this.large.tabIndex = 0;
        this.root.append(this.large);
        document.body.append(this.radar, this.root);
        const options = { signal: this.events.signal };
        this.radar.addEventListener('click', () => onToggle(true), options);
        this.root.querySelector('[data-close]')!.addEventListener('click', () => onToggle(false), options);
        this.root.addEventListener(
            'cancel',
            (e) => {
                e.preventDefault();
                onToggle(false);
            },
            options
        );
        this.root.querySelector('[data-center]')!.addEventListener(
            'click',
            () => {
                this.recenter();
                this.draw();
            },
            options
        );
        this.root
            .querySelectorAll<HTMLButtonElement>('[data-zoom]')
            .forEach((b) => b.addEventListener('click', () => this.scale(Number(b.dataset.zoom)), options));
        this.large.addEventListener(
            'wheel',
            (e) => {
                e.preventDefault();
                this.scale(e.deltaY < 0 ? 1.15 : 0.87);
            },
            { ...options, passive: false }
        );
        this.large.addEventListener(
            'pointerdown',
            (e) => {
                this.drag = { x: e.clientX, y: e.clientY, center: this.center };
                this.large.setPointerCapture(e.pointerId);
            },
            options
        );
        this.large.addEventListener(
            'pointermove',
            (e) => {
                if (!this.drag) return;
                const d = this.span() / this.zoom / this.large.getBoundingClientRect().width;
                this.center = [
                    this.drag.center[0] - (e.clientX - this.drag.x) * d,
                    this.drag.center[1] - (e.clientY - this.drag.y) * d
                ];
                this.draw();
            },
            options
        );
        this.large.addEventListener(
            'pointerup',
            () => {
                this.drag = null;
            },
            options
        );
        this.large.addEventListener(
            'pointercancel',
            () => {
                this.drag = null;
            },
            options
        );
        this.large.addEventListener(
            'keydown',
            (e) => {
                const offsets: Record<string, MapPoint> = {
                    ArrowLeft: [-1, 0],
                    ArrowRight: [1, 0],
                    ArrowUp: [0, -1],
                    ArrowDown: [0, 1]
                };
                const offset = offsets[e.key];
                if (offset) {
                    e.preventDefault();
                    this.center = [
                        this.center[0] + (offset[0] * 5) / this.zoom,
                        this.center[1] + (offset[1] * 5) / this.zoom
                    ];
                    this.draw();
                }
            },
            options
        );
    }

    get visible() {
        return this.root.open;
    }
    private span() {
        const b = this.hint?.map?.definition.bounds;
        return b ? Math.max(b.x[1] - b.x[0], (b.z[1] - b.z[0]) * 1.65) + 4 : 60;
    }
    private recenter() {
        this.center = this.hint?.map?.player ?? [0, 0];
    }
    private scale(by: number) {
        this.zoom = Math.max(0.5, Math.min(12, this.zoom * by));
        this.draw();
    }

    open(visible: boolean) {
        if (!visible) {
            this.root.close();
            return;
        }
        if (!this.hint?.map || this.root.open) return;
        const b = this.hint.map.definition.bounds;
        this.center = [(b.x[0] + b.x[1]) / 2, (b.z[0] + b.z[1]) / 2];
        this.zoom = 1;
        this.root.showModal();
        this.draw();
    }

    render(hint: NavigationHint | null, hidden = false) {
        const changed = this.hint?.map?.definition !== hint?.map?.definition;
        this.hint = hint;
        this.radar.hidden = hidden || !hint?.map || this.root.open;
        if (changed) {
            this.recenter();
            this.zoom = 1;
        }
        if (performance.now() - this.last < 100 && !changed) return;
        this.last = performance.now();
        this.caption.textContent =
            hint?.map?.blocked ??
            (hint?.map?.target ? `${hint.label} · ${hint.distance} m` : (hint?.label ?? 'Explore'));
        this.root.querySelector('[data-map-objective]')!.textContent = this.caption.textContent;
        this.draw();
    }

    private draw() {
        const map = this.hint?.map;
        if (!map) return;
        for (const [canvas, expanded] of [
            [this.canvas, false],
            [this.large, true]
        ] as const) {
            if (expanded && !this.root.open) continue;
            const c = canvas.getContext('2d')!,
                w = canvas.width,
                h = canvas.height;
            const indoor = map.definition.id === 'hospital' || map.definition.id === 'hospital-pair';
            const span = expanded ? this.span() / this.zoom : indoor ? 23 : 65;
            const scale = w / span;
            const center = expanded ? this.center : map.player;
            const xy = ([x, z]: MapPoint): MapPoint => [
                w / 2 + (x - center[0]) * scale,
                h / 2 + (z - center[1]) * scale
            ];
            c.clearRect(0, 0, w, h);
            c.save();
            if (!expanded) {
                c.beginPath();
                c.arc(w / 2, h / 2, w / 2 - 5, 0, Math.PI * 2);
                c.clip();
            }
            c.fillStyle = indoor ? '#243c33' : '#c0b997';
            c.fillRect(0, 0, w, h);
            const rects = (rectangles: typeof map.definition.walls, color: string) => {
                c.fillStyle = color;
                for (const r of rectangles) {
                    const [x, y] = xy([r.x - r.width / 2, r.z - r.depth / 2]);
                    c.fillRect(x, y, r.width * scale, r.depth * scale);
                }
            };
            rects(map.definition.water ?? [], '#326e78');
            rects(map.definition.roads ?? [], '#eee7d2');
            rects(map.definition.walls, indoor ? '#9aa898' : '#747968');
            if (expanded) {
                c.font = `${Math.max(15, Math.round((14 * canvas.width) / Math.max(300, canvas.getBoundingClientRect().width)))}px ui-monospace, monospace`;
                c.textAlign = 'center';
                for (const room of map.definition.rooms) {
                    const [x, y] = xy([room.x, room.z]);
                    c.fillStyle = '#0b1714';
                    c.fillRect(
                        x - c.measureText(room.label).width / 2 - 5,
                        y - 17,
                        c.measureText(room.label).width + 10,
                        23
                    );
                    c.fillStyle = '#f2ebdd';
                    c.fillText(room.label, x, y);
                }
            }
            if (map.route?.length) {
                c.strokeStyle = '#e8ac59';
                c.lineWidth = expanded ? 4 : 6;
                c.lineJoin = 'round';
                c.beginPath();
                map.route.forEach((p, i) => {
                    const [x, y] = xy(p);
                    if (i) c.lineTo(x, y);
                    else c.moveTo(x, y);
                });
                c.stroke();
            }
            if (map.target) {
                let [x, y] = xy(map.target);
                const dx = x - w / 2,
                    dy = y - h / 2,
                    distance = Math.hypot(dx, dy),
                    limit = w / 2 - 24;
                if (!expanded && distance > limit) {
                    x = w / 2 + (dx / distance) * limit;
                    y = h / 2 + (dy / distance) * limit;
                }
                c.fillStyle = '#e8ac59';
                c.strokeStyle = '#302817';
                c.lineWidth = 3;
                c.beginPath();
                c.moveTo(x, y - 12);
                c.lineTo(x + 10, y);
                c.lineTo(x, y + 12);
                c.lineTo(x - 10, y);
                c.closePath();
                c.fill();
                c.stroke();
            }
            const [px, py] = xy(map.player);
            c.save();
            c.translate(px, py);
            c.rotate(map.heading ?? 0);
            c.beginPath();
            c.moveTo(0, -13);
            c.lineTo(9, 10);
            c.lineTo(0, 5);
            c.lineTo(-9, 10);
            c.closePath();
            c.fillStyle = '#fffcef';
            c.strokeStyle = '#17302a';
            c.lineWidth = 3;
            c.fill();
            c.stroke();
            c.restore();
            c.restore();
            c.fillStyle = '#f2ebdd';
            c.font = 'bold 22px serif';
            c.textAlign = 'center';
            c.fillText('N', w / 2, 25);
        }
    }

    destroy() {
        this.events.abort();
        this.root.close();
        this.root.remove();
        this.radar.remove();
    }
}
