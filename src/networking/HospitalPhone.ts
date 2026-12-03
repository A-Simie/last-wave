export type PhoneRole = '017' | '018';
export type PhoneEvidence = 'load-chart' | 'transfer-strip';
export type PhoneMessageType = 'phone-use' | 'phone-ice' | 'phone-signal' | 'phone-text' | 'phone-share';
export type PhoneSignal =
    | { type: 'ready'; ready: boolean }
    | { type: 'hangup' }
    | { type: 'offer' | 'answer'; sdp: RTCSessionDescriptionInit }
    | { type: 'ice'; candidate: RTCIceCandidateInit };

export type HospitalPhoneState = {
    readonly opened: boolean;
    readonly available: boolean;
    readonly localAtPhone: boolean;
    readonly partnerAtPhone: boolean;
    readonly role: PhoneRole | null;
    readonly phase: 'idle' | 'waiting' | 'permission' | 'connecting' | 'connected' | 'text';
    readonly status: string;
    readonly microphoneActive: boolean;
    readonly microphoneMuted: boolean;
    readonly playbackMuted: boolean;
    readonly audioBlocked: boolean;
    readonly relayConfigured: boolean;
    readonly shareable: readonly PhoneEvidence[];
    readonly received: readonly PhoneEvidence[];
    readonly messages: readonly { readonly from: PhoneRole; readonly text: string }[];
    readonly messageRevision: number;
};

const roleValue = (value: unknown): value is PhoneRole => value === '017' || value === '018';
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object';

export const readPhoneSignal = (value: unknown): PhoneSignal | null => {
    if (!record(value)) return null;
    if (value.type === 'ready' && typeof value.ready === 'boolean') return { type: 'ready', ready: value.ready };
    if (value.type === 'hangup') return { type: 'hangup' };
    if (
        (value.type === 'offer' || value.type === 'answer') &&
        record(value.sdp) &&
        value.sdp.type === value.type &&
        typeof value.sdp.sdp === 'string' &&
        value.sdp.sdp.length <= 32768
    )
        return { type: value.type, sdp: { type: value.type, sdp: value.sdp.sdp } };
    if (
        value.type === 'ice' &&
        record(value.candidate) &&
        typeof value.candidate.candidate === 'string' &&
        value.candidate.candidate.length <= 4096
    ) {
        const candidate: RTCIceCandidateInit = { candidate: value.candidate.candidate };
        if (typeof value.candidate.sdpMid === 'string') candidate.sdpMid = value.candidate.sdpMid;
        if (
            typeof value.candidate.sdpMLineIndex === 'number' &&
            Number.isInteger(value.candidate.sdpMLineIndex) &&
            value.candidate.sdpMLineIndex >= 0
        )
            candidate.sdpMLineIndex = value.candidate.sdpMLineIndex;
        if (typeof value.candidate.usernameFragment === 'string')
            candidate.usernameFragment = value.candidate.usernameFragment;
        return { type: 'ice', candidate };
    }
    return null;
};

const readIceServers = (value: unknown): RTCIceServer[] | null => {
    if (!Array.isArray(value) || value.length > 12) return null;
    const servers: RTCIceServer[] = [];
    for (const server of value) {
        if (!record(server)) return null;
        const urls = typeof server.urls === 'string' ? [server.urls] : server.urls;
        if (
            !Array.isArray(urls) ||
            urls.length > 12 ||
            !urls.every(
                (url) => typeof url === 'string' && /^(stun|stuns|turn|turns):/i.test(url) && url.length <= 2048
            )
        )
            return null;
        const entry: RTCIceServer = { urls };
        if (typeof server.username === 'string') entry.username = server.username;
        if (typeof server.credential === 'string') entry.credential = server.credential;
        servers.push(entry);
    }
    return servers;
};

/** Room-authorized signaling stays on Colyseus; audio travels only between the two active receivers. */
export class HospitalPhone {
    readonly remoteAudio = document.createElement('audio');
    onChange: ((state: HospitalPhoneState) => void) | null = null;
    private readonly send: (type: PhoneMessageType, data: unknown) => void;
    private readonly events = new AbortController();
    private readonly listeners = new Set<(state: HospitalPhoneState) => void>();
    private opened = false;
    private pickupPending = false;
    private pickupTimer: ReturnType<typeof setTimeout> | null = null;
    private available = false;
    private localAtPhone = false;
    private partnerAtPhone = false;
    private role: PhoneRole | null = null;
    private phase: HospitalPhoneState['phase'] = 'idle';
    private status = 'The receiver is silent.';
    private stream: MediaStream | null = null;
    private peer: RTCPeerConnection | null = null;
    private remoteStream: MediaStream | null = null;
    private microphoneMuted = false;
    private muted = false;
    private audioBlocked = false;
    private relayConfigured = false;
    private iceServers: RTCIceServer[] = [];
    private iceReady = false;
    private iceRequestId = 0;
    private pendingIce: number | null = null;
    private peerReady = false;
    private readyAnnounced = false;
    private offering = false;
    private candidates: RTCIceCandidateInit[] = [];
    private signalQueue = Promise.resolve();
    private generation = 0;
    private voiceTimer: ReturnType<typeof setTimeout> | null = null;
    private destroyed = false;
    private readonly messages: { from: PhoneRole; text: string }[] = [];
    private messageRevision = 0;
    private shareable: PhoneEvidence[] = [];
    private received: PhoneEvidence[] = [];
    private cue: AudioContext | null = null;
    private cueGain: GainNode | null = null;

    constructor(send: (type: PhoneMessageType, data: unknown) => void) {
        this.send = send;
        this.remoteAudio.autoplay = true;
        this.remoteAudio.setAttribute('playsinline', '');
        this.remoteAudio.setAttribute('aria-label', 'Partner receiver audio');
        const options = { signal: this.events.signal };
        const leave = () => {
            if (this.opened) this.hangup();
        };
        window.addEventListener('blur', leave, options);
        window.addEventListener('pagehide', leave, options);
        document.addEventListener(
            'visibilitychange',
            () => {
                if (document.hidden) leave();
            },
            options
        );
    }

    get state(): HospitalPhoneState {
        return {
            opened: this.opened,
            available: this.available,
            localAtPhone: this.localAtPhone,
            partnerAtPhone: this.partnerAtPhone,
            role: this.role,
            phase: this.phase,
            status: this.status,
            microphoneActive: !!this.stream,
            microphoneMuted: this.muted || this.microphoneMuted,
            playbackMuted: this.muted,
            audioBlocked: this.audioBlocked,
            relayConfigured: this.relayConfigured,
            shareable: [...this.shareable],
            received: [...this.received],
            messages: this.messages.map((m) => ({ ...m })),
            messageRevision: this.messageRevision
        };
    }

    subscribe(listener: (state: HospitalPhoneState) => void) {
        this.listeners.add(listener);
        listener(this.state);
        return () => this.listeners.delete(listener);
    }

    private publish() {
        const state = this.state;
        this.onChange?.(state);
        for (const listener of this.listeners) listener(state);
    }

    open() {
        if (this.destroyed || this.opened) return;
        this.opened = true;
        this.pickupPending = true;
        this.pickupTimer = setTimeout(() => {
            if (this.pickupPending) this.hangup();
        }, 5000);
        this.phase = 'waiting';
        this.status = 'The receiver crackles. Waiting for the other patient to pick up.';
        this.send('phone-use', { open: true });
        this.crackle();
        this.publish();
    }

    receive(type: string, data: unknown) {
        if (this.destroyed) return;
        if (
            type === 'phone-state' &&
            record(data) &&
            typeof data.available === 'boolean' &&
            typeof data.localAtPhone === 'boolean' &&
            typeof data.partnerAtPhone === 'boolean' &&
            roleValue(data.role)
        ) {
            const lostPartner = this.partnerAtPhone && !data.partnerAtPhone;
            this.available = data.available;
            this.localAtPhone = data.localAtPhone;
            this.partnerAtPhone = data.partnerAtPhone;
            this.role = data.role;
            if (this.localAtPhone) {
                this.pickupPending = false;
                if (this.pickupTimer) clearTimeout(this.pickupTimer);
                this.pickupTimer = null;
            }
            this.shareable = Array.isArray(data.shareable)
                ? data.shareable.filter(
                      (entry): entry is PhoneEvidence => entry === 'load-chart' || entry === 'transfer-strip'
                  )
                : [];
            this.received = Array.isArray(data.received)
                ? data.received.filter(
                      (entry): entry is PhoneEvidence => entry === 'load-chart' || entry === 'transfer-strip'
                  )
                : [];
            if (this.opened && !this.pickupPending && (!this.available || !this.localAtPhone)) {
                this.hangup();
                return;
            }
            if (lostPartner) {
                this.stopVoice();
                this.phase = 'waiting';
                this.status = 'The other receiver went quiet. Return here when your partner picks up again.';
            }
            if (this.opened && this.partnerAtPhone) {
                if (this.phase === 'waiting') {
                    this.phase = 'text';
                    this.status = 'A stranger is on the line. Share the clue they need, or enable live voice.';
                }
            }
            this.advanceVoice();
            this.publish();
        } else if (type === 'phone-ice' && this.pendingIce !== null && record(data)) {
            if (data.requestId !== this.pendingIce) return;
            this.pendingIce = null;
            this.clearVoiceTimer();
            const servers = readIceServers(data.iceServers);
            if (!servers || typeof data.relayConfigured !== 'boolean') {
                this.failVoice('Live voice is unavailable right now. You can still use text.');
                return;
            }
            this.iceServers = servers;
            this.relayConfigured = data.relayConfigured;
            this.iceReady = true;
            this.advanceVoice();
            this.publish();
        } else if (
            type === 'phone-signal' &&
            this.opened &&
            this.localAtPhone &&
            this.partnerAtPhone &&
            record(data) &&
            roleValue(data.from) &&
            data.from !== this.role
        ) {
            const signal = readPhoneSignal(data.signal);
            if (!signal) return;
            const generation = this.generation;
            this.signalQueue = this.signalQueue
                .then(() => {
                    if (generation === this.generation) return this.handleSignal(signal);
                })
                .catch(() => {
                    if (generation === this.generation)
                        this.failVoice('The voice connection broke. Text remains available; enable voice to retry.');
                });
        } else if (
            type === 'phone-text' &&
            record(data) &&
            roleValue(data.from) &&
            typeof data.text === 'string' &&
            data.text.length <= 400
        ) {
            this.messages.push({ from: data.from, text: data.text });
            this.messageRevision++;
            if (this.messages.length > 100) this.messages.shift();
            this.publish();
        }
    }

    async enableVoice() {
        if (this.destroyed || !this.opened || !this.localAtPhone || this.stream || this.phase === 'permission') return;
        if (
            !window.isSecureContext ||
            !navigator.mediaDevices?.getUserMedia ||
            typeof RTCPeerConnection === 'undefined'
        ) {
            this.failVoice(
                'Voice needs a secure connection and a microphone-capable browser. Use the text receiver for now.'
            );
            return;
        }
        const generation = this.generation;
        this.phase = 'permission';
        this.status = 'Allow microphone access to speak through this receiver.';
        this.publish();
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
                video: false
            });
            if (this.destroyed || !this.opened || generation !== this.generation) {
                stream.getTracks().forEach((t) => t.stop());
                return;
            }
            this.stream = stream;
            this.applyMute();
            for (const track of stream.getAudioTracks())
                track.addEventListener(
                    'ended',
                    () => {
                        if (this.stream === stream) this.failVoice('Microphone access ended. Text remains available.');
                    },
                    { once: true }
                );
            this.phase = 'connecting';
            this.status = 'Preparing the voice connection…';
            this.pendingIce = ++this.iceRequestId;
            this.voiceTimer = setTimeout(() => {
                this.failVoice('Voice setup timed out. Enable voice to retry, or use the text receiver.');
            }, 8000);
            this.send('phone-ice', { requestId: this.pendingIce });
            this.crackle();
            this.publish();
        } catch {
            if (generation === this.generation)
                this.failVoice(
                    'Microphone access was denied or unavailable. You can still exchange every clue using text.'
                );
        }
    }

    sendText(text: string) {
        const message = text.trim();
        if (!this.opened || !this.localAtPhone || !this.partnerAtPhone || !message || message.length > 400)
            return false;
        this.send('phone-text', message);
        return true;
    }

    shareEvidence(kind: PhoneEvidence) {
        if (!this.opened || !this.localAtPhone || !this.partnerAtPhone || !this.shareable.includes(kind)) return false;
        this.send('phone-share', kind);
        return true;
    }

    setMuted(muted: boolean) {
        if (this.muted === muted) return;
        this.muted = muted;
        this.applyMute();
        this.publish();
    }
    setMicrophoneMuted(muted: boolean) {
        if (this.microphoneMuted === muted) return;
        this.microphoneMuted = muted;
        this.applyMute();
        this.publish();
    }
    private applyMute() {
        this.remoteAudio.muted = this.muted;
        for (const track of this.stream?.getAudioTracks() ?? []) track.enabled = !this.muted && !this.microphoneMuted;
        if (this.cueGain) this.cueGain.gain.value = this.muted ? 0 : 0.025;
    }

    async resumeAudio() {
        const generation = this.generation;
        try {
            await this.remoteAudio.play();
            if (generation !== this.generation) return;
            this.audioBlocked = false;
        } catch {
            if (generation !== this.generation) return;
            this.audioBlocked = true;
        }
        this.publish();
    }

    private advanceVoice() {
        if (this.phase !== 'connecting' || !this.iceReady || !this.localAtPhone) return;
        if (!this.partnerAtPhone) {
            this.status = 'Microphone ready. Waiting for the other receiver.';
            return;
        }
        if (!this.readyAnnounced) {
            this.readyAnnounced = true;
            this.send('phone-signal', { type: 'ready', ready: true } satisfies PhoneSignal);
        }
        if (!this.peerReady) {
            this.status = 'Microphone ready. Waiting for your partner to enable voice.';
            return;
        }
        this.status = 'Connecting both receivers…';
        this.voiceTimer ??= setTimeout(() => {
            this.failVoice('Voice could not connect. Enable voice to retry, or use the text receiver.');
        }, 30000);
        void this.maybeOffer();
    }

    private async maybeOffer() {
        if (
            !this.opened ||
            !this.localAtPhone ||
            !this.partnerAtPhone ||
            !this.stream ||
            !this.peerReady ||
            !this.iceReady ||
            this.role !== '017' ||
            this.offering ||
            this.peer
        )
            return;
        this.offering = true;
        const generation = this.generation;
        try {
            const peer = this.createPeer();
            await peer.setLocalDescription(await peer.createOffer());
            if (this.isCurrent(peer) && peer.localDescription)
                this.send('phone-signal', { type: 'offer', sdp: peer.localDescription.toJSON() } satisfies PhoneSignal);
        } catch {
            if (generation === this.generation)
                this.failVoice('Voice negotiation failed. Use text or enable voice to retry.');
        } finally {
            if (generation === this.generation) this.offering = false;
        }
    }

    private createPeer() {
        if (this.peer) return this.peer;
        const peer = new RTCPeerConnection({ iceServers: this.iceServers });
        this.peer = peer;
        for (const track of this.stream?.getAudioTracks() ?? []) peer.addTrack(track, this.stream!);
        peer.onicecandidate = ({ candidate }) => {
            if (candidate && this.peer === peer)
                this.send('phone-signal', { type: 'ice', candidate: candidate.toJSON() } satisfies PhoneSignal);
        };
        peer.ontrack = ({ streams, track }) => {
            if (this.peer !== peer) return;
            this.remoteStream = streams[0] ?? new MediaStream([track]);
            this.remoteAudio.srcObject = this.remoteStream;
            void this.resumeAudio();
        };
        peer.onconnectionstatechange = () => {
            if (this.peer !== peer) return;
            if (peer.connectionState === 'connected') {
                this.clearVoiceTimer();
                this.phase = 'connected';
                this.status =
                    'Live receiver connected. Both phones must remain active; use the microphone control to mute yourself.';
                this.publish();
            } else if (peer.connectionState === 'failed' || peer.connectionState === 'disconnected')
                this.failVoice(
                    this.relayConfigured
                        ? 'The voice connection was lost. Retry or continue using text.'
                        : 'The direct voice connection was lost. Retry or continue using text.'
                );
        };
        return peer;
    }

    private isCurrent(peer: RTCPeerConnection) {
        return this.peer === peer;
    }

    private async handleSignal(signal: PhoneSignal) {
        if (!this.opened || !this.localAtPhone || !this.partnerAtPhone) return;
        if (signal.type === 'ready') {
            if (!signal.ready) {
                this.stopVoice();
                this.phase = 'text';
                this.status = 'Your partner ended voice. The text receiver is still connected.';
                this.publish();
                return;
            }
            const acknowledge = !this.peerReady && this.readyAnnounced;
            this.peerReady = true;
            if (acknowledge) this.send('phone-signal', { type: 'ready', ready: true } satisfies PhoneSignal);
            this.advanceVoice();
            this.publish();
            return;
        }
        if (signal.type === 'hangup') {
            this.stopVoice();
            this.phase = 'text';
            this.status =
                'Your partner hung up the voice receiver. Text remains available while both phones are active.';
            this.publish();
            return;
        }
        if (signal.type === 'ice') {
            if (this.candidates.length >= 64) return;
            if (this.peer?.remoteDescription) await this.peer.addIceCandidate(signal.candidate);
            else this.candidates.push(signal.candidate);
            return;
        }
        if (!this.stream || !this.iceReady) return;
        if (signal.type === 'offer') {
            if (this.role !== '018' || this.peer) return;
            const peer = this.createPeer();
            await peer.setRemoteDescription(signal.sdp);
            await this.flushCandidates(peer);
            await peer.setLocalDescription(await peer.createAnswer());
            if (this.isCurrent(peer) && peer.localDescription)
                this.send('phone-signal', {
                    type: 'answer',
                    sdp: peer.localDescription.toJSON()
                } satisfies PhoneSignal);
        } else if (
            signal.type === 'answer' &&
            this.role === '017' &&
            this.peer?.signalingState === 'have-local-offer'
        ) {
            const peer = this.peer;
            await peer.setRemoteDescription(signal.sdp);
            await this.flushCandidates(peer);
        }
    }

    private async flushCandidates(peer: RTCPeerConnection) {
        for (const candidate of this.candidates.splice(0)) {
            if (this.peer !== peer) return;
            await peer.addIceCandidate(candidate);
        }
    }
    private failVoice(message: string) {
        if (this.readyAnnounced && this.localAtPhone && this.partnerAtPhone)
            this.send('phone-signal', { type: 'ready', ready: false } satisfies PhoneSignal);
        this.stopVoice();
        this.phase = this.opened ? 'text' : 'idle';
        this.status = message;
        this.publish();
    }
    private stopVoice() {
        this.generation++;
        this.pendingIce = null;
        this.iceReady = false;
        this.iceServers = [];
        this.relayConfigured = false;
        this.peerReady = false;
        this.readyAnnounced = false;
        this.offering = false;
        this.candidates = [];
        this.clearVoiceTimer();
        const peer = this.peer;
        this.peer = null;
        if (peer) {
            peer.onicecandidate = null;
            peer.ontrack = null;
            peer.onconnectionstatechange = null;
            peer.close();
        }
        const stream = this.stream;
        this.stream = null;
        stream?.getTracks().forEach((track) => track.stop());
        this.remoteStream?.getTracks().forEach((track) => track.stop());
        this.remoteStream = null;
        this.remoteAudio.pause();
        this.remoteAudio.srcObject = null;
        this.audioBlocked = false;
        void this.cue?.close().catch(() => undefined);
        this.cue = null;
        this.cueGain = null;
    }

    private clearVoiceTimer() {
        if (this.voiceTimer) clearTimeout(this.voiceTimer);
        this.voiceTimer = null;
    }

    private crackle() {
        if (this.muted || this.destroyed) return;
        try {
            void this.cue?.close().catch(() => undefined);
            const context = new AudioContext(),
                gain = context.createGain(),
                filter = context.createBiquadFilter(),
                source = context.createBufferSource();
            this.cue = context;
            this.cueGain = gain;
            const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * 0.35), context.sampleRate),
                samples = buffer.getChannelData(0);
            for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * (i % 1700 < 900 ? 1 : 0.15);
            source.buffer = buffer;
            filter.type = 'bandpass';
            filter.frequency.value = 1400;
            filter.Q.value = 0.6;
            gain.gain.value = 0.025;
            source.connect(filter);
            filter.connect(gain);
            gain.connect(context.destination);
            source.onended = () => {
                source.disconnect();
                filter.disconnect();
                gain.disconnect();
                if (this.cue === context) {
                    this.cue = null;
                    this.cueGain = null;
                }
                void context.close().catch(() => undefined);
            };
            source.start();
            void context.resume().catch(() => undefined);
        } catch {
            this.cue = null;
            this.cueGain = null;
        }
    }

    hangup() {
        if (!this.opened && !this.stream && !this.peer) return;
        if (this.opened) {
            this.send('phone-signal', { type: 'hangup' } satisfies PhoneSignal);
            this.send('phone-use', { open: false });
        }
        this.opened = false;
        this.pickupPending = false;
        if (this.pickupTimer) clearTimeout(this.pickupTimer);
        this.pickupTimer = null;
        this.localAtPhone = false;
        this.partnerAtPhone = false;
        this.stopVoice();
        this.phase = 'idle';
        this.status = 'Receiver replaced. Return to a phone to communicate again.';
        this.publish();
    }

    destroy() {
        if (this.destroyed) return;
        this.hangup();
        this.destroyed = true;
        this.events.abort();
        this.listeners.clear();
        this.onChange = null;
        this.remoteAudio.remove();
    }
}
