import { ServerError } from '@colyseus/core';

export class WardAccount {
    constructor(env = process.env, fetcher = globalThis.fetch) {
        const configuredUrl = env.SUPABASE_URL?.trim() || env.VITE_SUPABASE_URL?.trim() || '';
        this.publicKey = env.SUPABASE_ANON_KEY?.trim() || env.VITE_SUPABASE_ANON_KEY?.trim() || '';
        this.fetcher = fetcher;
        this.userEndpoint = configuredUrl ? new URL('/auth/v1/user', configuredUrl) : null;
        if (this.userEndpoint) {
            const { protocol, hostname, username, password } = this.userEndpoint;
            const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(hostname);
            if (username || password || (protocol !== 'https:' && !(protocol === 'http:' && loopback)))
                throw new Error('SUPABASE_URL must be a trusted HTTPS project URL.');
        }
    }

    async verify(token) {
        if (typeof token !== 'string' || !token || token.length > 8192)
            throw new ServerError(401, 'Sign in with a valid Supabase account to enter the ward.');
        if (!this.userEndpoint || !this.publicKey)
            throw new ServerError(503, 'Ward account verification is unavailable.');
        let user;
        try {
            const response = await this.fetcher(this.userEndpoint, {
                headers: { apikey: this.publicKey, Authorization: `Bearer ${token}` },
                redirect: 'error',
                signal: AbortSignal.timeout(5000)
            });
            if (response.ok) user = await response.json();
            else if (![400, 401, 403].includes(response.status)) throw new Error('Supabase unavailable');
        } catch {
            throw new ServerError(503, 'Ward account verification is unavailable.');
        }
        if (typeof user?.id !== 'string' || !user.id || user.is_anonymous === true)
            throw new ServerError(401, 'Sign in with a valid Supabase account to enter the ward.');
        return { accountId: user.id };
    }
}
