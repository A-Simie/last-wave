import assert from 'node:assert/strict';
import { test } from 'node:test';

import { HospitalPhone, readPhoneSignal } from '../src/networking/HospitalPhone.ts';

class Track extends EventTarget {
    enabled = true;
    stopped = false;
    stop() {
        this.stopped = true;
        this.enabled = false;
    }
}
const streamWith = (track) => ({ getTracks: () => [track], getAudioTracks: () => [track] });
class Peer {
    static instances = [];
    connectionState = 'new';
    signalingState = 'stable';
    localDescription = null;
    remoteDescription = null;
    closed = false;
    constructor() {
        Peer.instances.push(this);
    }
    addTrack() {
        return undefined;
    }
    async createOffer() {
        return { type: 'offer', sdp: 'v=0' };
    }
    async createAnswer() {
        return { type: 'answer', sdp: 'v=0' };
    }
    async setLocalDescription(description) {
        this.localDescription = { ...description, toJSON: () => description };
        this.signalingState = description.type === 'offer' ? 'have-local-offer' : 'stable';
    }
    async setRemoteDescription(description) {
        this.remoteDescription = description;
    }
    async addIceCandidate() {
        return undefined;
    }
    close() {
        this.closed = true;
    }
}

const setup = (getUserMedia) => {
    const keys = ['window', 'document', 'navigator', 'RTCPeerConnection'];
    const descriptors = new Map(keys.map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
    const window = new EventTarget();
    window.isSecureContext = true;
    const document = new EventTarget();
    document.hidden = false;
    const audio = {
        muted: false,
        srcObject: null,
        setAttribute: () => undefined,
        play: async () => undefined,
        pause: () => undefined,
        remove: () => undefined
    };
    document.createElement = () => audio;
    Object.defineProperties(globalThis, {
        window: { value: window, configurable: true },
        document: { value: document, configurable: true },
        navigator: { value: { mediaDevices: { getUserMedia } }, configurable: true },
        RTCPeerConnection: { value: Peer, configurable: true }
    });
    const sent = [],
        phone = new HospitalPhone((type, data) => sent.push({ type, data }));
    return {
        phone,
        sent,
        window,
        audio,
        restore: () => {
            phone.destroy();
            for (const [key, descriptor] of descriptors) {
                if (descriptor) Object.defineProperty(globalThis, key, descriptor);
                else delete globalThis[key];
            }
        }
    };
};
const pickup = (phone, extra = {}) => {
    phone.open();
    phone.receive('phone-state', { available: true, localAtPhone: false, partnerAtPhone: true, role: '017' });
    assert.equal(phone.state.opened, true, 'an in-flight pickup survives an older presence broadcast');
    phone.receive('phone-state', { available: true, localAtPhone: true, partnerAtPhone: true, role: '017', ...extra });
};
const settle = () => new Promise((resolve) => setImmediate(resolve));

test('opening the receiver does not request a microphone; late permission after hangup stops every returned track', async () => {
    let calls = 0,
        grant;
    const track = new Track(),
        context = setup(() => {
            calls++;
            return new Promise((resolve) => {
                grant = resolve;
            });
        });
    try {
        pickup(context.phone);
        assert.equal(calls, 0);
        assert.equal(
            context.sent.some(({ type }) => type === 'phone-ice'),
            false
        );
        const enabling = context.phone.enableVoice();
        assert.equal(calls, 1);
        context.phone.hangup();
        grant(streamWith(track));
        await enabling;
        assert.equal(track.stopped, true);
        assert.equal(context.phone.state.microphoneActive, false);
        assert.equal(context.phone.state.opened, false);
        assert.ok(context.sent.some(({ type, data }) => type === 'phone-use' && data.open === false));
    } finally {
        context.restore();
    }
});

test('explicit consent and ICE readiness precede signaling; focus loss closes peer, microphone and remote playback', async () => {
    Peer.instances = [];
    const microphone = new Track(),
        remote = new Track(),
        context = setup(async () => streamWith(microphone));
    try {
        pickup(context.phone);
        await context.phone.enableVoice();
        assert.equal(
            context.sent.some(({ type, data }) => type === 'phone-signal' && data.type === 'ready' && data.ready),
            false
        );
        const requests = context.sent.filter(({ type }) => type === 'phone-ice');
        assert.equal(requests.length, 1);
        context.phone.receive('phone-ice', { ...requests[0].data, iceServers: [], relayConfigured: false });
        context.phone.receive('phone-signal', { from: '018', signal: { type: 'ready', ready: true } });
        await settle();
        assert.equal(Peer.instances.length, 1);
        const peer = Peer.instances[0];
        peer.ontrack({ streams: [streamWith(remote)], track: remote });
        peer.connectionState = 'connected';
        peer.onconnectionstatechange();
        await settle();
        assert.equal(context.phone.state.phase, 'connected');
        context.phone.setMuted(true);
        assert.equal(microphone.enabled, false);
        assert.equal(context.audio.muted, true);
        context.window.dispatchEvent(new Event('blur'));
        assert.equal(microphone.stopped, true);
        assert.equal(remote.stopped, true);
        assert.equal(peer.closed, true);
        assert.equal(context.audio.srcObject, null);
        assert.equal(context.phone.state.opened, false);
    } finally {
        context.restore();
    }
});

test('phone authority gates text/evidence and partner departure stops microphone while retaining readable messages', async () => {
    const microphone = new Track(),
        context = setup(async () => streamWith(microphone));
    try {
        context.phone.open();
        assert.equal(context.phone.sendText('The load is 20A.'), false);
        assert.equal(context.phone.shareEvidence('load-chart'), false);
        pickup(context.phone, { shareable: ['load-chart'], received: ['transfer-strip'] });
        assert.equal(context.phone.sendText('The load is 20A.'), true);
        assert.equal(context.phone.shareEvidence('load-chart'), true);
        assert.equal(context.phone.shareEvidence('transfer-strip'), false);
        await context.phone.enableVoice();
        context.phone.receive('phone-text', { from: '018', text: 'Keep the ward lamps isolated.' });
        context.phone.receive('phone-state', {
            available: true,
            localAtPhone: true,
            partnerAtPhone: false,
            role: '017'
        });
        assert.equal(microphone.stopped, true);
        assert.equal(context.phone.state.messages[0].text, 'Keep the ward lamps isolated.');
        assert.equal(context.phone.state.opened, true);
        assert.equal(context.phone.sendText('Are you there?'), false);
    } finally {
        context.restore();
    }
});

test('malformed signaling cannot reach the peer connection', () => {
    assert.equal(readPhoneSignal({ type: 'offer', sdp: { type: 'answer', sdp: 'v=0' } }), null);
    assert.equal(readPhoneSignal({ type: 'offer', sdp: { type: 'offer', sdp: 'x'.repeat(32769) } }), null);
    assert.equal(readPhoneSignal({ type: 'ice', candidate: { candidate: 123 } }), null);
    assert.deepEqual(readPhoneSignal({ type: 'ready', ready: false }), { type: 'ready', ready: false });
});

test('early peer consent survives microphone activation and stale ICE cannot start a later attempt', async () => {
    Peer.instances = [];
    const context = setup(async () => streamWith(new Track()));
    const ready = () => context.phone.receive('phone-signal', { from: '018', signal: { type: 'ready', ready: true } });
    try {
        pickup(context.phone);
        ready();
        await context.phone.enableVoice();
        const first = context.sent.at(-1).data.requestId;
        context.phone.hangup();
        pickup(context.phone);
        ready();
        await context.phone.enableVoice();
        const second = context.sent.at(-1).data.requestId;
        assert.notEqual(first, second);
        context.phone.receive('phone-ice', { requestId: first, iceServers: [], relayConfigured: true });
        await settle();
        assert.equal(Peer.instances.length, 0);
        assert.equal(context.phone.state.relayConfigured, false);
        context.phone.receive('phone-ice', { requestId: second, iceServers: [], relayConfigured: false });
        await settle();
        assert.equal(Peer.instances.length, 1);
        assert.ok(context.sent.some(({ type, data }) => type === 'phone-signal' && data.type === 'offer'));
    } finally {
        context.restore();
    }
});

test('denied microphone permission leaves text working without sending an ICE request', async () => {
    const context = setup(async () => {
        throw new Error('Permission denied');
    });
    try {
        pickup(context.phone);
        await context.phone.enableVoice();
        assert.equal(context.phone.state.phase, 'text');
        assert.equal(
            context.sent.some(({ type }) => type === 'phone-ice'),
            false
        );
        assert.equal(context.phone.sendText('I have the chart.'), true);
    } finally {
        context.restore();
    }
});
