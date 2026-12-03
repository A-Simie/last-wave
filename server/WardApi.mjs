export class WardApi {
    constructor(env = process.env) {
        this.url = env.WARD_API_URL?.replace(/\/$/, '') || '';
        this.key = env.WARD_API_KEY || '';
        this.stun = (env.STUN_URLS ?? '')
            .split(',')
            .map((url) => url.trim())
            .filter(Boolean);
        if (this.url) {
            const parsed = new URL(this.url);
            if (
                !['http:', 'https:'].includes(parsed.protocol) ||
                parsed.username ||
                parsed.password ||
                this.key.length < 32
            )
                throw new Error('WARD_API_URL requires an HTTP(S) address and WARD_API_KEY of at least 32 characters.');
        }
    }

    async request(path, body) {
        const response = await fetch(`${this.url}${path}`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${this.key}`, 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(4000)
        });
        if (!response.ok) throw new Error(`Ward API rejected the request (${response.status}).`);
        return response.json();
    }

    async ice(roomId, patientId) {
        if (this.url) {
            try {
                const ice = await this.request('/internal/voice/ice', { roomId, patientId });
                if (Array.isArray(ice?.iceServers) && ice.iceServers.length && typeof ice.relayConfigured === 'boolean')
                    return ice;
            } catch {
                console.warn('Ward relay credentials unavailable. Falling back to direct WebRTC.');
            }
        }
        return { iceServers: this.stun.length ? [{ urls: this.stun }] : [], expiresAt: null, relayConfigured: false };
    }

    publisher(roomId) {
        let latest = null,
            running = null;
        const flush = async () => {
            while (latest) {
                const next = latest;
                latest = null;
                try {
                    await this.request(`/internal/ward-checkpoints/${encodeURIComponent(roomId)}`, next);
                } catch {
                    console.warn('Hospital checkpoint API unavailable. The live room remains active.');
                    break;
                }
            }
        };
        return {
            publish: (revision, snapshot) => {
                if (!this.url) return;
                latest = { revision, snapshot };
                if (!running)
                    running = flush().finally(() => {
                        running = null;
                    });
            },
            finish: async () => {
                await running;
            }
        };
    }
}
