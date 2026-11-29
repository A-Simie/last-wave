import type { ClueViewState } from '../episodes/episode-02/ClueViewer';
import { CLUE_TOTAL } from '../episodes/episode-02/hospital';
import { drawFootage } from '../episodes/episode-02/HospitalDisplays';

/**
 * Readable discovery view for a casebook clue. The reveal animation is a short rise-and-turn that CSS removes
 * under prefers-reduced-motion; every fact is plain text (no texture-only or colour-only information).
 */
export class CluePanel {
    private readonly root = document.createElement('dialog');
    private readonly closeButton: HTMLButtonElement;
    private readonly onClose: () => void;
    private readonly recording = document.createElement('canvas');
    private readonly events = new AbortController();
    private frame = 0;
    private playing = false;
    private clock = 0;
    private previous = 0;

    private readonly onCancel = (event: Event) => {
        event.preventDefault();
        this.onClose();
    };

    constructor(onClose: () => void) {
        this.onClose = onClose;
        this.root.id = 'clue-view';
        this.root.className = 'clue-panel';
        this.root.setAttribute('aria-labelledby', 'clue-title');
        this.root.innerHTML = `
            <div class="clue-heading">
                <p class="eyebrow" data-clue-count></p>
                <button type="button" data-clue-close>Close</button>
            </div>
            <h2 id="clue-title"></h2>
            <p class="clue-found" data-clue-found></p>
            <section class="evidence-recording" data-recording hidden><div data-preview></div><div class="map-tools"><button type="button" data-replay>Replay footage</button><button type="button" data-pause>Pause</button><button type="button" data-transcript>Read transcript</button></div></section>
            <div class="clue-document" data-clue-document role="group" aria-label="Document text"></div>
            <p data-clue-summary></p>
            <dl class="clue-notes">
                <dt>Observed</dt><dd data-clue-observed></dd>
                <dt>Uncertain</dt><dd data-clue-uncertain></dd>
                <dt>Next step</dt><dd data-clue-next></dd>
            </dl>
            <p class="clue-reaction" data-clue-reaction></p>
            <p class="clue-hint desktop-controls">Enter or Esc closes. This page stays in your casebook (J).</p>
            <p class="clue-hint touch-controls">This page stays in your casebook.</p>
        `;
        this.closeButton = this.root.querySelector<HTMLButtonElement>('[data-clue-close]')!;
        this.root.addEventListener('cancel', this.onCancel);
        this.closeButton.addEventListener('click', onClose);
        this.recording.width = 768;
        this.recording.height = 400;
        this.recording.setAttribute(
            'aria-label',
            'Camera 04 transfer recording. Faces obscured. Read the transcript below.'
        );
        this.root.querySelector('[data-preview]')!.append(this.recording);
        const options = { signal: this.events.signal };
        this.root.querySelector('[data-replay]')!.addEventListener(
            'click',
            () => {
                this.clock = 0;
                this.playing = true;
                this.previous = performance.now();
                this.animate(this.previous);
            },
            options
        );
        this.root.querySelector('[data-pause]')!.addEventListener(
            'click',
            () => {
                this.playing = !this.playing;
                this.root.querySelector('[data-pause]')!.textContent = this.playing ? 'Pause' : 'Play';
                this.previous = performance.now();
                this.animate(this.previous);
            },
            options
        );
        this.root
            .querySelector('[data-transcript]')!
            .addEventListener(
                'click',
                () =>
                    this.root
                        .querySelector('[data-clue-document]')!
                        .scrollIntoView({ block: 'center', behavior: 'instant' }),
                options
            );
        document.body.append(this.root);
    }

    private text(selector: string, value: string) {
        this.root.querySelector(selector)!.textContent = value;
    }

    private animate = (now: number) => {
        cancelAnimationFrame(this.frame);
        if (!this.root.open) return;
        if (this.playing && !document.hidden && document.hasFocus())
            this.clock += Math.min(0.1, (now - this.previous) / 1000);
        this.previous = now;
        drawFootage(this.recording.getContext('2d')!, this.recording.width, this.recording.height, this.clock, true);
        if (this.playing) this.frame = requestAnimationFrame(this.animate);
    };

    render(state: ClueViewState | null) {
        if (!state) {
            cancelAnimationFrame(this.frame);
            this.playing = false;
            this.root.close();
            this.root.classList.remove('clue-reveal');
            return;
        }
        const { clue, revisit } = state;
        this.root.dataset.evidence =
            clue.evidence ?? (clue.number === 1 ? 'wristband' : clue.number === 3 ? 'recording' : 'file');
        this.root.querySelector<HTMLElement>('[data-recording]')!.hidden = this.root.dataset.evidence !== 'recording';
        this.text(
            '[data-clue-count]',
            `${clue.number ? `Clue ${String(clue.number).padStart(2, '0')} of ${CLUE_TOTAL}` : 'Ward record'}${revisit ? ' \u00b7 reviewed' : ''}`
        );
        this.text('#clue-title', clue.title);
        this.text('[data-clue-found]', `Found at: ${clue.found}`);
        this.root.querySelector('[data-clue-document]')!.replaceChildren(
            ...clue.body.map((line) => {
                const row = document.createElement('p');
                row.textContent = line;
                return row;
            })
        );
        this.text('[data-clue-summary]', clue.summary);
        this.text('[data-clue-observed]', clue.observed);
        this.text('[data-clue-uncertain]', clue.uncertain);
        this.text('[data-clue-next]', clue.nextStep);
        this.text('[data-clue-reaction]', `“${clue.reaction}”`);
        if (!this.root.open) {
            this.root.classList.remove('clue-reveal');
            void this.root.offsetWidth;
            if (!revisit) this.root.classList.add('clue-reveal');
            this.root.showModal();
            this.root.scrollTop = 0;
            this.closeButton.focus({ preventScroll: true });
        }
        if (this.root.dataset.evidence === 'recording') {
            this.clock = 2.4;
            this.playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
            this.previous = performance.now();
            this.animate(this.previous);
        }
    }

    destroy() {
        cancelAnimationFrame(this.frame);
        this.events.abort();
        this.root.close();
        this.root.removeEventListener('cancel', this.onCancel);
        this.closeButton.removeEventListener('click', this.onClose);
        this.root.remove();
    }
}
