import type { HospitalSession } from '../networking/HospitalSession';

export class HospitalNetworkPanel {
    private readonly root = document.createElement('dialog');
    private readonly events = new AbortController();
    private busy = false;
    constructor(connect: (code: string) => Promise<void>, close: () => void) {
        this.root.className = 'network-panel';
        this.root.setAttribute('aria-labelledby', 'network-title');
        this.root.innerHTML = `<div class="modal-heading"><p class="eyebrow">Episode 02 · Two strangers</p><button type="button" data-close>Close</button></div>
            <h2 id="network-title">A second heartbeat.</h2><p>You both survive the wave and wake on floor five, in separate wings. Search each floor, exchange the clues your partner needs, and unlock your own stair access downward. On the ground floor you finally meet, and the last circuit door needs both of you at once.</p>
            <p>Invent a ward code, share it with the person you want to play with, and you both type it here on your own device. Leave it blank to be matched with another survivor. This is the hospital chapter. Your Episode 1 checkpoint stays available.</p>
            <form><label for="ward-code">Private ward code (optional)</label><input id="ward-code" name="code" autocomplete="off" maxlength="12" pattern="[A-Za-z0-9]{4,12}" placeholder="e.g. LANTERN" /><button type="submit">Find my partner</button></form>
            <p data-network-status role="status" aria-live="polite"></p><p class="modal-footnote">Headphones recommended. Wall phones carry live voice, text and clues once you restore their circuit. A live run survives a connection break for two minutes.</p>`;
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
        this.root.querySelector('form')!.addEventListener(
            'submit',
            (e) => {
                e.preventDefault();
                if (this.busy) return;
                const code = this.root.querySelector<HTMLInputElement>('input')!.value.trim().toUpperCase();
                this.busy = true;
                this.feedback('Finding a ward…');
                this.root.querySelector<HTMLButtonElement>('[type=submit]')!.disabled = true;
                void connect(code)
                    .catch((error: unknown) =>
                        this.feedback(
                            error instanceof Error
                                ? error.message
                                : 'Could not reach the hospital server. Check the connection and try again.'
                        )
                    )
                    .finally(() => {
                        this.busy = false;
                        this.root.querySelector<HTMLButtonElement>('[type=submit]')!.disabled = false;
                    });
            },
            opts
        );
        document.body.append(this.root);
    }
    render(open: boolean) {
        if (open && !this.root.open) this.root.showModal();
        else if (!open) this.root.close();
    }
    feedback(text: string) {
        this.root.querySelector('[data-network-status]')!.textContent = text;
    }
    destroy() {
        this.events.abort();
        this.root.close();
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
                void session.reconnect().catch(() => this.say(session.status));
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
        this.root.querySelector('[data-surge]')!.textContent = view?.unlocked
            ? 'SURGE COMPLETE · Exit released'
            : view?.self.armed
              ? `Contact latched · ${Math.floor(view.surge)} / 6 seconds · Stay at your machine`
              : session.status;
        this.root.querySelectorAll<HTMLButtonElement>('[data-radio]').forEach((b) => {
            b.disabled = !view?.revealed || !view.partnerOnline;
        });
    }
    destroy() {
        this.events.abort();
        this.root.remove();
    }
}
