export class PuzzlePanel {
    private readonly root = document.createElement('dialog');
    private readonly events = new AbortController();
    private submit: ((value: string) => void) | null = null;
    private readonly onPause: (paused: boolean) => void;
    constructor(onPause: (paused: boolean) => void) {
        this.onPause = onPause;
        this.root.className = 'puzzle-panel';
        this.root.setAttribute('aria-labelledby', 'puzzle-title');
        this.root.innerHTML = `<div class="modal-heading"><p class="eyebrow">Facilities · Manual override</p><button type="button" data-close>Close</button></div><h2 id="puzzle-title"></h2><p data-puzzle-text></p><form><label for="puzzle-code">Three-digit sequence</label><input id="puzzle-code" inputmode="numeric" pattern="[1-4]{3}" maxlength="3" autocomplete="off" required /><button type="submit">Apply sequence</button></form><p data-feedback role="status" aria-live="polite"></p>`;
        const opts = { signal: this.events.signal };
        this.root.addEventListener(
            'cancel',
            (e) => {
                e.preventDefault();
                this.close();
            },
            opts
        );
        this.root.querySelector('[data-close]')!.addEventListener('click', () => this.close(), opts);
        this.root.querySelector('form')!.addEventListener(
            'submit',
            (e) => {
                e.preventDefault();
                const code = this.root.querySelector<HTMLInputElement>('input')!.value;
                const submit = this.submit;
                this.close();
                submit?.(code);
            },
            opts
        );
        document.body.append(this.root);
    }
    open(title: string, text: string, submit: (value: string) => void) {
        this.submit = submit;
        this.root.querySelector('h2')!.textContent = title;
        this.root.querySelector('[data-puzzle-text]')!.textContent = text;
        this.root.querySelector<HTMLInputElement>('input')!.value = '';
        this.root.showModal();
    }
    close() {
        if (!this.root.open) return;
        this.submit = null;
        this.root.close();
        this.onPause(false);
    }
    destroy() {
        this.events.abort();
        this.root.close();
        this.root.remove();
    }
}
