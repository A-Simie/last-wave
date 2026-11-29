import type { BeachAudioState } from '../episode-01/BeachAudio';

/** Original synthesized room tone and radio carrier, activated only by the shared sound control. */
export class HospitalAudio {
    onStateChange: (() => void) | null = null;
    private context: AudioContext | null = null;
    private gain: GainNode | null = null;
    private oscillators: OscillatorNode[] = [];
    private muted = true;
    private paused = false;
    private phase: BeachAudioState['phase'] = 'idle';
    get state(): BeachAudioState {
        return { phase: this.phase, muted: this.muted };
    }
    start() {
        try {
            if (!this.context) {
                const context = new AudioContext();
                this.context = context;
                this.gain = context.createGain();
                this.gain.gain.value = 0;
                this.gain.connect(context.destination);
                for (const frequency of [49, 73.5, 98.3]) {
                    const oscillator = context.createOscillator();
                    oscillator.type = 'sine';
                    oscillator.frequency.value = frequency;
                    oscillator.connect(this.gain);
                    oscillator.start();
                    this.oscillators.push(oscillator);
                }
            }
            void this.context
                .resume()
                .then(() => {
                    this.phase = 'playing';
                    this.sync();
                })
                .catch(() => {
                    this.phase = 'blocked';
                    this.onStateChange?.();
                });
        } catch {
            this.phase = 'unavailable';
            this.onStateChange?.();
        }
    }
    setMuted(value: boolean) {
        this.muted = value;
        this.sync();
    }
    setPaused(value: boolean) {
        this.paused = value;
        this.sync();
    }
    private sync() {
        if (this.context && this.gain)
            this.gain.gain.setTargetAtTime(this.muted || this.paused ? 0 : 0.012, this.context.currentTime, 0.12);
        this.onStateChange?.();
    }
    radio() {
        if (!this.context || this.muted || this.paused || !this.gain) return;
        const oscillator = this.context.createOscillator(),
            envelope = this.context.createGain();
        oscillator.type = 'triangle';
        oscillator.frequency.value = 670;
        envelope.gain.value = 0.11;
        oscillator.connect(envelope);
        envelope.connect(this.gain);
        oscillator.start();
        oscillator.stop(this.context.currentTime + 0.12);
        oscillator.onended = () => {
            oscillator.disconnect();
            envelope.disconnect();
        };
    }
    destroy() {
        this.oscillators.forEach((o) => {
            o.stop();
            o.disconnect();
        });
        this.oscillators = [];
        this.gain?.disconnect();
        void this.context?.close();
        this.onStateChange = null;
    }
}
