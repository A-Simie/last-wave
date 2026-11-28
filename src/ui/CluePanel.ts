import type { ClueViewState } from '../episodes/episode-02/ClueViewer';
import { CLUE_TOTAL } from '../episodes/episode-02/hospital';

/**
 * Readable discovery view for a casebook clue. The reveal animation is a short rise-and-turn that CSS removes
 * under prefers-reduced-motion; every fact is plain text (no texture-only or colour-only information).
 */
export class CluePanel {
    private readonly root = document.createElement('dialog');
    private readonly closeButton: HTMLButtonElement;
    private readonly onClose: () => void;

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
            <div class="clue-document" data-clue-document role="group" aria-label="Document text"></div>
            <p data-clue-summary></p>
            <dl class="clue-notes">
                <dt>What you saw</dt><dd data-clue-observed></dd>
                <dt>What doesn’t fit</dt><dd data-clue-uncertain></dd>
                <dt>Where to look next</dt><dd data-clue-next></dd>
            </dl>
            <p class="clue-reaction" data-clue-reaction></p>
            <p class="clue-hint desktop-controls">Enter or Esc closes. This page stays in your casebook (J).</p>
            <p class="clue-hint touch-controls">This page stays in your casebook.</p>
        `;
        this.closeButton = this.root.querySelector<HTMLButtonElement>('[data-clue-close]')!;
        this.root.addEventListener('cancel', this.onCancel);
        this.closeButton.addEventListener('click', onClose);
        document.body.append(this.root);
    }

    private text(selector: string, value: string) {
        this.root.querySelector(selector)!.textContent = value;
    }

    render(state: ClueViewState | null) {
        if (!state) {
            this.root.close();
            this.root.classList.remove('clue-reveal');
            return;
        }
        const { clue, revisit } = state;
        this.text(
            '[data-clue-count]',
            `Clue ${String(clue.number).padStart(2, '0')} of ${CLUE_TOTAL}${revisit ? ' · reviewed' : ''}`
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
            this.root.classList.add('clue-reveal');
            this.root.showModal();
            this.root.scrollTop = 0;
            this.closeButton.focus({ preventScroll: true });
        }
    }

    destroy() {
        this.root.close();
        this.root.removeEventListener('cancel', this.onCancel);
        this.closeButton.removeEventListener('click', this.onClose);
        this.root.remove();
    }
}
