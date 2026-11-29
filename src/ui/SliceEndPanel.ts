/** End card for the first playable Episode 2 slice (South Ward). It is honest about what is not built yet. */
export class SliceEndPanel {
    private readonly root = document.createElement('dialog');
    private readonly events = new AbortController();
    private open = false;

    constructor(onSave: () => void, onStay: () => void, onRestart: () => void) {
        this.root.id = 'slice-end';
        this.root.className = 'transition-panel slice-end';
        this.root.setAttribute('aria-labelledby', 'slice-end-title');
        this.root.tabIndex = -1;
        this.root.innerHTML = `
            <img class="startup-brand" src="${import.meta.env.BASE_URL}assets/last-wave-logo.svg" width="360" height="103" alt="Last Wave" />
            <p class="eyebrow">Episode 02 · South Ward</p>
            <h2 id="slice-end-title">Daylight, and a city that should not be there</h2>
            <p data-slice-story>Three of ten clues, a damaged recorder and an open door behind you. Beyond the hospital grounds
                the lanterns of Kiroween are already lit, and somewhere out there is Subject 018. To be continued.</p>
            <div class="wave-ending-actions">
                <button type="button" data-slice-save>Save Episode 2 checkpoint</button>
                <button type="button" data-slice-stay>Stay in the ward</button>
                <button type="button" data-slice-restart>Restart the ward</button>
            </div>
            <p data-slice-feedback role="status" aria-live="polite"></p>
        `;
        const options = { signal: this.events.signal };
        this.root.querySelector('[data-slice-save]')!.addEventListener('click', onSave, options);
        this.root.querySelector('[data-slice-stay]')!.addEventListener('click', onStay, options);
        this.root.querySelector('[data-slice-restart]')!.addEventListener('click', onRestart, options);
        this.root.addEventListener('cancel', (event) => event.preventDefault(), options);
        document.body.append(this.root);
    }

    get visible() {
        return this.open;
    }

    render(visible: boolean, paired = false) {
        if (this.open === visible) return;
        this.open = visible;
        this.feedback('');
        this.root.querySelector('h2')!.textContent = paired
            ? 'Two strangers. One way out.'
            : 'Daylight, and a city that should not be there';
        if (paired)
            this.root.querySelector('[data-slice-story]')!.textContent =
                'Neither of you recognizes the other. The hospital tried to keep you apart; the door only opened when you worked together. “Do I know you?” Neither answer feels safe. Beyond the threshold, Kiroween is waiting. To be continued.';
        this.root.querySelector<HTMLButtonElement>('[data-slice-save]')!.hidden = paired;
        this.root.querySelector<HTMLButtonElement>('[data-slice-restart]')!.hidden = paired;
        if (!visible) {
            this.root.close();
            return;
        }
        this.root.showModal();
        this.root.querySelector<HTMLButtonElement>('[data-slice-save]')!.focus({ preventScroll: true });
    }

    feedback(message: string) {
        this.root.querySelector('[data-slice-feedback]')!.textContent = message;
    }

    destroy() {
        this.events.abort();
        this.root.close();
        this.root.remove();
    }
}
