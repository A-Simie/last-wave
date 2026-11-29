import type { HospitalPhone, HospitalPhoneState } from '../networking/HospitalPhone';

export class HospitalPhonePanel {
    private readonly root = document.createElement('dialog');
    private readonly events = new AbortController();
    private readonly phone: HospitalPhone;
    private readonly onClose: () => void;
    private readonly unsubscribe: () => void;
    private readonly messages: HTMLElement;
    private readonly input: HTMLInputElement;
    private count = -1;
    private closing = false;

    constructor(phone: HospitalPhone, onClose: () => void) {
        this.phone = phone;
        this.onClose = onClose;
        this.root.className = 'network-panel phone-panel';
        this.root.setAttribute('aria-labelledby', 'phone-title');
        this.root.innerHTML = `<div class="modal-heading"><p class="eyebrow">Ward extension · Pair circuit</p><button type="button" data-phone-close>Replace receiver</button></div><h2 id="phone-title">A voice through the static.</h2><p data-phone-status role="status" aria-live="polite"></p><p data-phone-presence></p><div class="map-tools"><button type="button" data-phone-voice>Enable live voice</button><button type="button" data-phone-mute>Mute microphone</button><button type="button" data-phone-play hidden>Play received audio</button></div><p data-phone-relay class="modal-footnote"></p><section aria-labelledby="phone-evidence-title"><h3 id="phone-evidence-title">Evidence exchange</h3><div class="map-tools"><button type="button" data-share-load>Pass load chart</button><button type="button" data-share-transfer>Pass transfer strip</button></div><p data-phone-received></p></section><section aria-labelledby="phone-text-title"><h3 id="phone-text-title">Text receiver</h3><div class="phone-messages" data-phone-messages role="log" aria-live="polite" aria-relevant="additions"></div><form><label for="phone-message">Tell the other patient what you found</label><input id="phone-message" name="message" maxlength="400" autocomplete="off" required /><button type="submit" data-phone-send>Transmit clue</button></form></section><p class="modal-footnote">Only the two active receivers can communicate. Leaving this phone, switching away, or replacing the receiver stops your microphone immediately. Text works without microphone permission.</p>`;
        this.messages = this.root.querySelector<HTMLElement>('[data-phone-messages]')!;
        this.messages.style.maxHeight = '220px';
        this.messages.style.overflowY = 'auto';
        this.input = this.root.querySelector<HTMLInputElement>('input')!;
        this.input.style.letterSpacing = 'normal';
        this.input.style.fontSize = '14px';
        this.root.append(phone.remoteAudio);
        const options = { signal: this.events.signal };
        this.root.querySelector('[data-phone-close]')!.addEventListener('click', () => this.close(), options);
        this.root.addEventListener(
            'cancel',
            (e) => {
                e.preventDefault();
                this.close();
            },
            options
        );
        this.root.querySelector('[data-phone-voice]')!.addEventListener(
            'click',
            () => {
                void phone.enableVoice();
            },
            options
        );
        this.root
            .querySelector('[data-phone-mute]')!
            .addEventListener('click', () => phone.setMicrophoneMuted(!phone.state.microphoneMuted), options);
        this.root.querySelector('[data-phone-play]')!.addEventListener(
            'click',
            () => {
                void phone.resumeAudio();
            },
            options
        );
        this.root
            .querySelector('[data-share-load]')!
            .addEventListener('click', () => phone.shareEvidence('load-chart'), options);
        this.root
            .querySelector('[data-share-transfer]')!
            .addEventListener('click', () => phone.shareEvidence('transfer-strip'), options);
        this.root.querySelector('form')!.addEventListener(
            'submit',
            (e) => {
                e.preventDefault();
                if (phone.sendText(this.input.value)) this.input.value = '';
            },
            options
        );
        document.body.append(this.root);
        this.unsubscribe = phone.subscribe((state) => this.update(state));
    }

    private update(state: HospitalPhoneState) {
        this.root.querySelector('[data-phone-status]')!.textContent = state.status;
        this.root.querySelector('[data-phone-presence]')!.textContent = state.partnerAtPhone
            ? 'Two receivers active · your partner is listening.'
            : 'Other receiver: unattended.';
        const voice = this.root.querySelector<HTMLButtonElement>('[data-phone-voice]')!;
        voice.disabled = !state.localAtPhone || state.microphoneActive || state.phase === 'permission';
        voice.textContent =
            state.phase === 'permission'
                ? 'Waiting for microphone…'
                : state.microphoneActive
                  ? state.phase === 'connected'
                      ? 'Voice connected'
                      : 'Microphone ready'
                  : 'Enable live voice';
        const mute = this.root.querySelector<HTMLButtonElement>('[data-phone-mute]')!;
        mute.disabled = !state.microphoneActive || state.playbackMuted;
        mute.textContent = state.microphoneMuted ? 'Unmute microphone' : 'Mute microphone';
        mute.setAttribute('aria-pressed', String(state.microphoneMuted));
        this.root.querySelector<HTMLButtonElement>('[data-phone-play]')!.hidden = !state.audioBlocked;
        this.root.querySelector('[data-phone-relay]')!.textContent = state.playbackMuted
            ? 'Game sound is muted. Enable sound in the shared HUD to hear or transmit voice.'
            : state.relayConfigured
              ? 'Relay available for calls across different networks.'
              : 'If voice does not connect, use the text receiver. Voice across different networks needs the hosted relay.';
        this.input.disabled = !state.localAtPhone || !state.partnerAtPhone;
        this.root.querySelector<HTMLButtonElement>('[data-phone-send]')!.disabled = this.input.disabled;
        this.root.querySelector<HTMLButtonElement>('[data-share-load]')!.disabled =
            this.input.disabled || !state.shareable.includes('load-chart');
        this.root.querySelector<HTMLButtonElement>('[data-share-transfer]')!.disabled =
            this.input.disabled || !state.shareable.includes('transfer-strip');
        this.root.querySelector('[data-phone-received]')!.textContent = state.received.length
            ? `Received from your partner: ${state.received.map((kind) => (kind === 'load-chart' ? 'maintenance load chart' : 'transfer authorization strip')).join(' · ')}`
            : 'Your partner may have the missing half of your evidence.';
        if (state.messageRevision !== this.count) {
            this.count = state.messageRevision;
            this.messages.replaceChildren(
                ...state.messages.map((message) => {
                    const row = document.createElement('p');
                    row.textContent = `${message.from === state.role ? 'You' : 'Unknown patient'}: ${message.text}`;
                    return row;
                })
            );
            this.messages.scrollTop = this.messages.scrollHeight;
        }
        if (!state.opened && this.root.open && !this.closing) {
            this.root.close();
            this.onClose();
        }
    }

    private close() {
        if (this.closing) return;
        this.closing = true;
        const wasOpen = this.root.open;
        this.root.close();
        this.phone.hangup();
        if (wasOpen) this.onClose();
        this.closing = false;
    }

    render(open: boolean) {
        if (!open) {
            this.close();
            return;
        }
        if (!this.phone.state.opened) this.phone.open();
        if (!this.root.open) {
            this.root.showModal();
            this.root.querySelector<HTMLButtonElement>('[data-phone-close]')!.focus({ preventScroll: true });
        }
        this.update(this.phone.state);
    }

    destroy() {
        this.closing = true;
        this.unsubscribe();
        this.phone.hangup();
        this.root.close();
        this.events.abort();
        this.root.remove();
    }
}
