import type { HospitalSession } from '../networking/HospitalSession';

export class HospitalNetworkPanel {
    private readonly root = document.createElement('dialog');
    private readonly events = new AbortController();
    private readonly connect: (signal: AbortSignal) => Promise<void>;
    private readonly retry: HTMLButtonElement;
    private search: AbortController | null = null;
    constructor(connect: (signal: AbortSignal) => Promise<void>, close: () => void) {
        this.connect = connect;
        this.root.className = 'network-panel';
        this.root.setAttribute('aria-labelledby', 'network-title');
        this.root.innerHTML = `<div class="modal-heading"><p class="eyebrow">Episode 02 · Two strangers</p><button type="button" data-close>Back</button></div>
            <h2 id="network-title">A second heartbeat.</h2><p>You both survive the wave and wake on floor five, in separate wings. Search each floor, exchange the clues your partner needs, and unlock your own stair access downward. On the ground floor you finally meet, and the last circuit door needs both of you at once.</p>
            <p data-network-status role="status" aria-live="polite"></p><button type="button" data-retry hidden>Try again</button>
            <p class="modal-footnote">When you both reach a wall phone, pick up and select Enable live voice, or use the text receiver. A live run survives a connection break for two minutes.</p>`;
        const opts = { signal: this.events.signal };
        this.root.querySelector('[data-close]')!.addEventListener('click', close, opts);
        this.root.addEventListener(
            'cancel',
            (e) => {
                e.preventDefault();
                close();
            },
            opts
        );
        this.retry = this.root.querySelector<HTMLButtonElement>('[data-retry]')!;
        this.retry.addEventListener('click', () => void this.findPartner(), opts);
        document.body.append(this.root);
    }

    private async findPartner() {
        if (this.search) return;
        const search = new AbortController();
        this.search = search;
        this.retry.hidden = true;
        this.feedback('Finding another survivor…');
        try {
            await this.connect(search.signal);
        } catch (error) {
            if (search.signal.aborted) return;
            this.feedback(error instanceof Error ? error.message : 'Could not reach the ward. Try again.');
            this.retry.hidden = false;
        } finally {
            if (this.search === search) this.search = null;
        }
    }

    render(open: boolean) {
        if (open && !this.root.open) {
            this.root.showModal();
            void this.findPartner();
        } else if (!open) {
            this.search?.abort();
            this.search = null;
            this.root.close();
        }
    }
    feedback(text: string) {
        this.root.querySelector('[data-network-status]')!.textContent = text;
    }
    destroy() {
        this.events.abort();
        this.render(false);
        this.root.remove();
    }
}

export class HospitalRadio {
    private readonly root = document.createElement('aside');
    private readonly events = new AbortController();
    private lastText = '';
    constructor(session: HospitalSession, hint: () => string) {
        this.root.className = 'hospital-radio';
        this.root.setAttribute('aria-label', 'Ward radio');
        this.root.innerHTML = `<p class="eyebrow">Ward channel · 04</p><p data-status role="status" aria-live="polite"></p><progress max="6" value="0" aria-label="Cooperative power surge"></progress><p data-surge></p><div class="radio-actions"><button data-radio="here">I’m here</button><button data-radio="ready">Ready</button><button data-radio="wait">Wait</button><button data-radio="stranger">Do I know you?</button></div><div class="radio-tools"><button data-hint>Need a hint</button><button data-reconnect>Reconnect</button></div>`;
        const opts = { signal: this.events.signal };
        this.root
            .querySelectorAll<HTMLButtonElement>('[data-radio]')
            .forEach((b) => b.addEventListener('click', () => session.radio(b.dataset.radio!), opts));
        this.root.querySelector('[data-hint]')!.addEventListener('click', () => this.say(hint()), opts);
        this.root.querySelector('[data-reconnect]')!.addEventListener(
            'click',
            () => {
                void session.reconnect().catch(() => undefined);
            },
            opts
        );
        document.body.append(this.root);
    }
    say(text: string) {
        if (text === this.lastText) return;
        this.lastText = text;
        this.root.querySelector('[data-status]')!.textContent = text;
    }
    render(session: HospitalSession, paused: boolean) {
        this.root.hidden = paused;
        const view = session.view;
        this.root.querySelector('progress')!.value = view?.surge ?? 0;
        this.root.querySelector('[data-surge]')!.textContent = !session.connected
            ? session.status
            : view?.unlocked
              ? 'SURGE COMPLETE · Exit released'
              : view?.self.armed
                ? `Contact latched · ${Math.floor(view.surge)} / 6 seconds · Stay at your machine`
                : session.status;
        this.root.querySelectorAll<HTMLButtonElement>('[data-radio]').forEach((b) => {
            b.disabled = !session.connected || !view?.revealed || !view.partnerOnline;
        });
        const reconnect = this.root.querySelector<HTMLButtonElement>('[data-reconnect]')!;
        reconnect.hidden = session.connected;
        reconnect.disabled = session.connecting;
    }
    destroy() {
        this.events.abort();
        this.root.remove();
    }
}
