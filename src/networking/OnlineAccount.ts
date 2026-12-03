type Episode = 1 | 2;
type Credentials = { email: string; password: string };
type AuthTokens = {
    access_token: string;
    refresh_token: string;
    expires_in: number;
    user: { id: string; email?: string; is_anonymous?: boolean };
};
type Session = AuthTokens & { expires_at: number };
type StoragePort = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
type OnlineAccountOptions = { url?: string; publicKey?: string; storage?: StoragePort; fetcher?: typeof fetch };

class AccountResponseError extends Error {
    readonly status: number;

    constructor(status: number) {
        super(`Online account service returned ${status}.`);
        this.status = status;
    }
}

const SESSION_KEY = 'last-wave.account-session.v1';
const environment = (import.meta as ImportMeta & { env?: ImportMetaEnv }).env;
const defaultUrl = environment?.VITE_SUPABASE_URL?.replace(/\/$/, '') ?? '';
const defaultPublicKey = environment?.VITE_SUPABASE_ANON_KEY ?? '';

export class OnlineAccount {
    private session: Session | null = null;
    private writes: Promise<void> = Promise.resolve();
    private readonly baseUrl: string;
    private readonly publicKey: string;
    private readonly storage?: StoragePort;
    private readonly fetcher: typeof fetch;

    constructor(options: OnlineAccountOptions = {}) {
        this.baseUrl = (options.url ?? defaultUrl).trim().replace(/\/$/, '');
        this.publicKey = (options.publicKey ?? defaultPublicKey).trim();
        this.storage = options.storage;
        this.fetcher = options.fetcher ?? globalThis.fetch.bind(globalThis);
    }

    get configured() {
        return Boolean(this.baseUrl && this.publicKey);
    }

    get signedIn() {
        return Boolean(this.session?.access_token);
    }

    get accountId() {
        return this.session?.user.id ?? null;
    }

    async wardCredentials() {
        await this.requireSession();
        const session = this.session;
        if (!session) throw new Error('Sign in to enter the ward.');
        return { accountId: session.user.id, accessToken: session.access_token };
    }

    async restore() {
        if (!this.configured) return false;
        if (this.session) return true;
        try {
            const raw = this.getStorage().getItem(SESSION_KEY);
            if (!raw) return false;
            const saved = JSON.parse(raw) as Session | null;
            if (!saved || !this.validTokens(saved) || !Number.isFinite(saved.expires_at)) return this.clearSession();
            if (saved.expires_at <= Date.now() + 30_000) {
                await this.refresh(saved);
                return true;
            }
            try {
                const user = await this.authRequest<AuthTokens['user']>('/auth/v1/user', {
                    method: 'GET',
                    headers: { Authorization: `Bearer ${saved.access_token}` }
                });
                if (!user || user.id !== saved.user.id || user.is_anonymous === true) return this.clearSession();
                this.session = { ...saved, user };
            } catch (error) {
                if (!(error instanceof AccountResponseError) || error.status !== 401) throw error;
                await this.refresh(saved);
            }
            return this.signedIn;
        } catch (error) {
            if (
                error instanceof SyntaxError ||
                (error instanceof AccountResponseError && [400, 401, 403].includes(error.status))
            )
                return this.clearSession();
            return false;
        }
    }

    async login({ email, password }: Credentials) {
        this.requireConfiguration();
        const tokens = await this.authRequest<AuthTokens>('/auth/v1/token?grant_type=password', {
            method: 'POST',
            body: JSON.stringify({ email: email.trim(), password })
        });
        this.accept(tokens);
    }

    async register({ email, password }: Credentials) {
        this.requireConfiguration();
        const result = await this.authRequest<AuthTokens | { user?: { id?: string }; access_token?: string }>(
            '/auth/v1/signup',
            { method: 'POST', body: JSON.stringify({ email: email.trim(), password }) }
        );
        if ('access_token' in result && typeof result.access_token === 'string' && 'refresh_token' in result)
            this.accept(result as AuthTokens);
        return this.signedIn;
    }

    async signOut() {
        if (this.session) {
            try {
                await this.authRequest('/auth/v1/logout', { method: 'POST' });
            } catch {
                // Local session removal still succeeds when the provider is unavailable.
            }
        }
        this.clearSession();
    }

    async loadCheckpoint(episode: Episode): Promise<unknown | null> {
        await this.requireSession();
        const rows = await this.dataRequest<{ snapshot: unknown }[]>(
            `/rest/v1/player_checkpoints?episode=eq.${episode}&select=snapshot&limit=1`,
            { method: 'GET' }
        );
        return rows[0]?.snapshot ?? null;
    }

    saveCheckpoint(episode: Episode, save: unknown) {
        if (!this.session) return Promise.reject(new Error('Sign in to save online.'));
        const version = (save as { version?: unknown } | null)?.version;
        if (version !== (episode === 1 ? 5 : 1) || !save || typeof save !== 'object')
            return Promise.reject(new Error('The checkpoint format is invalid.'));
        const request = this.writes.then(async () => {
            await this.requireSession();
            await this.dataRequest('/rest/v1/rpc/save_player_checkpoint', {
                method: 'POST',
                body: JSON.stringify({ p_episode: episode, p_format_version: version, p_snapshot: save })
            });
        });
        this.writes = request.catch(() => undefined);
        return request;
    }

    async deleteCheckpoint(episode: Episode) {
        await this.requireSession();
        await this.dataRequest('/rest/v1/rpc/delete_player_checkpoint', {
            method: 'POST',
            body: JSON.stringify({ p_episode: episode })
        });
    }

    private async refresh(session = this.session) {
        if (!session) throw new Error('Sign-in expired.');
        const tokens = await this.authRequest<AuthTokens>('/auth/v1/token?grant_type=refresh_token', {
            method: 'POST',
            body: JSON.stringify({ refresh_token: session.refresh_token })
        });
        if (tokens?.user?.id !== session.user.id) throw new AccountResponseError(401);
        this.accept(tokens);
    }

    private async requireSession() {
        if (!this.session) throw new Error('Sign in to use online checkpoints.');
        if (this.session.expires_at <= Date.now() + 30_000) await this.refresh();
    }

    private requireConfiguration() {
        if (!this.configured) throw new Error('Online accounts are not configured yet.');
    }

    private getStorage(): StoragePort {
        if (this.storage) return this.storage;
        if (typeof sessionStorage === 'undefined') throw new Error('Session storage is unavailable.');
        return sessionStorage;
    }

    private validTokens(tokens: AuthTokens) {
        return (
            typeof tokens.access_token === 'string' &&
            !!tokens.access_token &&
            typeof tokens.refresh_token === 'string' &&
            !!tokens.refresh_token &&
            typeof tokens.user?.id === 'string' &&
            !!tokens.user.id &&
            tokens.user.is_anonymous !== true &&
            Number.isFinite(tokens.expires_in) &&
            tokens.expires_in > 0
        );
    }

    private accept(tokens: AuthTokens) {
        if (!tokens || !this.validTokens(tokens)) throw new Error('The account provider returned an invalid session.');
        this.session = { ...tokens, expires_at: Date.now() + tokens.expires_in * 1000 };
        try {
            this.getStorage().setItem(SESSION_KEY, JSON.stringify(this.session));
        } catch {
            this.session = null;
            throw new Error('Session storage is unavailable.');
        }
    }

    private clearSession() {
        this.session = null;
        try {
            this.getStorage().removeItem(SESSION_KEY);
        } catch {
            // A private browsing policy may block session storage.
        }
        return false;
    }

    private async authRequest<T = void>(path: string, options: RequestInit): Promise<T> {
        return this.request<T>(path, options, false);
    }

    private async dataRequest<T = void>(path: string, options: RequestInit): Promise<T> {
        return this.request<T>(path, options, true);
    }

    private async request<T>(path: string, options: RequestInit, authenticated: boolean): Promise<T> {
        this.requireConfiguration();
        const headers = new Headers(options.headers);
        headers.set('apikey', this.publicKey);
        headers.set('Content-Type', 'application/json');
        if (authenticated) {
            if (!this.session) throw new Error('Sign in to continue.');
            headers.set('Authorization', `Bearer ${this.session.access_token}`);
        } else if (!headers.has('Authorization')) {
            headers.set('Authorization', `Bearer ${this.session?.access_token ?? this.publicKey}`);
        }
        const response = await this.fetcher(`${this.baseUrl}${path}`, {
            ...options,
            headers,
            cache: 'no-store',
            signal: AbortSignal.timeout(8_000)
        });
        if (!response.ok) {
            if (authenticated && response.status === 401) this.clearSession();
            throw new AccountResponseError(response.status);
        }
        if (response.status === 204) return undefined as T;
        return (await response.json()) as T;
    }
}
