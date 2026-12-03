import type { ForestAudioState } from './ForestAudio';
import type { ForestTimeline } from './ForestTimeline';

export type ForestAuthentication = {
    login: (credentials: { email: string; password: string }) => Promise<void>;
    register?: (credentials: { email: string; password: string }) => Promise<boolean>;
    signedIn: () => boolean;
    signOut?: () => Promise<void>;
    ready?: Promise<unknown>;
    configured: boolean;
};

export class ForestLogin {
    readonly root = document.createElement('section');
    private readonly events = new AbortController();
    private readonly board: HTMLElement;
    private readonly form: HTMLFormElement;
    private readonly feedback: HTMLElement;
    private readonly caption: HTMLElement;
    private readonly skip: HTMLButtonElement;
    private readonly replay: HTMLButtonElement;
    private readonly sound: HTMLButtonElement;
    private ready = false;
    private busy = false;
    private entering = false;
    private registering = false;
    private signedIn = false;
    private disposed = false;
    private audioState: ForestAudioState = 'loading';
    private readonly timeline: ForestTimeline;
    private readonly onEnter: () => void;
    private readonly authentication: ForestAuthentication;

    private readonly skipDialog: HTMLDialogElement;
    private readonly autoplay: HTMLButtonElement;
    private readonly onDialog: (open: boolean) => void;

    constructor(
        timeline: ForestTimeline,
        onEnter: () => void,
        onSound: () => void,
        intro: { alwaysSkip: boolean; onChoose: (always: boolean) => void; onDialog: (open: boolean) => void },
        authentication: ForestAuthentication
    ) {
        this.onDialog = intro.onDialog;
        this.timeline = timeline;
        this.onEnter = onEnter;
        this.authentication = authentication;
        this.root.id = 'forest-entry';
        this.root.setAttribute('aria-label', 'The forest entrance');
        this.root.innerHTML = `
            <div class="forest-vignette" aria-hidden="true"></div>
            <header class="forest-topline"><span>LAST WAVE <i> / </i> THE FOREST ENTRANCE</span>
                <div><button type="button" data-forest-sound aria-pressed="false">Enable sound</button>
                <button type="button" data-forest-skip>Skip intro <span aria-hidden="true">↗</span></button></div></header>
            <div class="forest-darkness" aria-hidden="true"></div>
            <div class="forest-board" data-forest-board inert aria-hidden="true">
                <div class="forest-wood">
                    <span class="forest-nail forest-nail-left" aria-hidden="true"></span>
                    <span class="forest-nail forest-nail-right" aria-hidden="true"></span>
                    <p class="forest-eyebrow">YOU FOUND THE WAY</p>
                    <img class="forest-logo" src="${import.meta.env.BASE_URL}assets/last-wave-logo.svg" width="300" height="86" alt="Last Wave" />
                    <p class="forest-tagline">Some stories should stay buried.</p>
                    <div class="forest-divider" aria-hidden="true"><span>✦</span></div>
                    <h1>Welcome back, wanderer.</h1>
                    <p class="forest-intro">The forest remembers. Do you?</p>
                    <form data-forest-form>
                        <div class="forest-credentials">
                            <label for="forest-username">Email</label>
                            <input id="forest-username" name="username" type="email" autocomplete="email" required maxlength="254" placeholder="you@example.com" />
                            <label for="forest-password">Password</label>
                            <div class="forest-password"><input id="forest-password" name="password" type="password" autocomplete="current-password" required placeholder="Keep it close" />
                                <button type="button" data-forest-password aria-controls="forest-password" aria-pressed="false" aria-label="Show password">Show</button></div>
                        </div>
                        <p class="forest-feedback" data-forest-feedback role="status" aria-live="polite"></p>
                        <button class="forest-enter" type="submit">SIGN IN <span aria-hidden="true">→</span></button>
                    </form>
                    <p class="forest-account">New to the unknown? <button type="button" data-forest-account>Create an account</button></p>
                    <p class="forest-account" data-forest-session hidden>Signed in. Checkpoints sync to your account. <button type="button" data-forest-signout>Sign out</button></p>
                    <button class="forest-replay" type="button" data-forest-replay>↻ Replay the entrance</button>
                    <button class="forest-replay" type="button" data-forest-autoplay hidden>▶ Play the intro on every visit</button>
                </div>
            </div>
            <dialog class="forest-skip-dialog" data-forest-skip-dialog aria-labelledby="forest-skip-title" aria-describedby="forest-skip-text">
                <div class="forest-wood">
                    <span class="forest-nail forest-nail-left" aria-hidden="true"></span>
                    <span class="forest-nail forest-nail-right" aria-hidden="true"></span>
                    <p class="forest-eyebrow">LEAVE THE DARK BEHIND?</p>
                    <h2 id="forest-skip-title">Skip the intro</h2>
                    <p id="forest-skip-text" class="forest-intro">Skip it just this once, or every time you return. You can turn the intro back on from the sign-in board.</p>
                    <div class="forest-skip-choices">
                        <button type="button" class="forest-enter" data-forest-skip-always>ALWAYS SKIP</button>
                        <button type="button" class="forest-local" data-forest-skip-once>Just this time</button>
                        <button type="button" class="forest-replay" data-forest-skip-cancel>Keep watching</button>
                    </div>
                </div>
            </dialog>
            <p class="forest-caption" data-forest-caption role="status" aria-live="polite" aria-atomic="true"></p>
            <footer class="forest-footer"><span>STAY CLOSE. KEEP THE LIGHT ON.</span><a href="${import.meta.env.BASE_URL}assets/credits.html" target="_blank" rel="noopener">Asset credits ↗</a></footer>`;
        this.board = this.root.querySelector('[data-forest-board]')!;
        this.form = this.root.querySelector('form')!;
        this.feedback = this.root.querySelector('[data-forest-feedback]')!;
        this.caption = this.root.querySelector('[data-forest-caption]')!;
        this.skip = this.root.querySelector('[data-forest-skip]')!;
        this.replay = this.root.querySelector('[data-forest-replay]')!;
        this.sound = this.root.querySelector('[data-forest-sound]')!;
        this.setAccountState(authentication.signedIn());
        const listen = (selector: string, action: () => void) =>
            this.root.querySelector(selector)!.addEventListener('click', action, { signal: this.events.signal });
        this.skipDialog = this.root.querySelector<HTMLDialogElement>('[data-forest-skip-dialog]')!;
        this.autoplay = this.root.querySelector<HTMLButtonElement>('[data-forest-autoplay]')!;
        this.autoplay.hidden = !intro.alwaysSkip;
        listen('[data-forest-skip]', () => this.askToSkip());
        const skipNow = (always: boolean) => {
            this.skipDialog.close();
            intro.onChoose(always);
            this.autoplay.hidden = !always;
            timeline.skip();
            this.render();
        };
        listen('[data-forest-skip-always]', () => skipNow(true));
        listen('[data-forest-skip-once]', () => skipNow(false));
        listen('[data-forest-skip-cancel]', () => this.skipDialog.close());
        this.skipDialog.addEventListener(
            'close',
            () => {
                intro.onDialog(false);
                if (!this.timeline.state.ready) this.skip.focus({ preventScroll: true });
            },
            { signal: this.events.signal }
        );
        listen('[data-forest-autoplay]', () => {
            intro.onChoose(false);
            this.autoplay.hidden = true;
            this.setFeedback('The intro will play every time you open Last Wave.');
        });
        listen('[data-forest-replay]', () => {
            if (this.busy) return;
            timeline.replay();
            this.form.reset();
            this.render();
            this.skip.focus({ preventScroll: true });
        });
        listen('[data-forest-sound]', onSound);
        this.root.addEventListener(
            'pointerdown',
            (event) => {
                const target = event.target;
                if (
                    this.audioState === 'blocked' &&
                    target instanceof HTMLElement &&
                    !target.closest('[data-forest-sound]')
                )
                    onSound();
            },
            { signal: this.events.signal }
        );
        listen('[data-forest-password]', () => {
            const input = this.form.elements.namedItem('password') as HTMLInputElement;
            const button = this.root.querySelector('[data-forest-password]')!;
            const showing = input.type === 'password';
            input.type = showing ? 'text' : 'password';
            button.textContent = showing ? 'Hide' : 'Show';
            button.setAttribute('aria-pressed', String(showing));
            button.setAttribute('aria-label', showing ? 'Hide password' : 'Show password');
        });
        listen('[data-forest-account]', () => {
            if (this.busy) return;
            if (!authentication?.register) return;
            this.registering = !this.registering;
            this.root.querySelector('[data-forest-account]')!.textContent = this.registering
                ? 'I already have an account — sign in'
                : 'Create an account';
            this.form.querySelector<HTMLButtonElement>('[type=submit]')!.innerHTML = this.registering
                ? 'CREATE ACCOUNT <span aria-hidden="true">→</span>'
                : 'SIGN IN <span aria-hidden="true">→</span>';
            const password = this.form.elements.namedItem('password') as HTMLInputElement;
            password.autocomplete = this.registering ? 'new-password' : 'current-password';
            password.minLength = 8;
            this.setFeedback(
                this.registering ? 'Create an account to keep your progress online.' : 'Sign in to continue your story.'
            );
        });
        listen('[data-forest-signout]', () => {
            if (!authentication?.signOut || this.busy) return;
            this.busy = true;
            void authentication
                .signOut()
                .then(() => {
                    this.setAccountState(false);
                })
                .catch(() => this.setFeedback('We could not sign you out right now. Please try again.'))
                .finally(() => (this.busy = false));
        });
        this.form.addEventListener(
            'submit',
            (event) => {
                event.preventDefault();
                void this.login();
            },
            { signal: this.events.signal }
        );
        this.root.addEventListener(
            'keydown',
            (event) => {
                if (event.key === 'Escape' && !this.timeline.state.ready && !this.skipDialog.open) {
                    event.preventDefault();
                    this.askToSkip();
                }
            },
            { signal: this.events.signal }
        );
        document.body.append(this.root);
        document.body.classList.add('forest-active');
        this.render();
    }

    private async login() {
        if (this.busy || !this.ready) return;
        if (!this.authentication.configured) {
            this.setFeedback(
                this.registering
                    ? 'We could not create your account right now. Please try again later.'
                    : 'We could not sign you in right now. Please try again later.'
            );
            return;
        }
        if (this.authentication.signedIn()) {
            this.onEnter();
            return;
        }
        if (!this.form.reportValidity()) return;
        this.busy = true;
        this.root.setAttribute('aria-busy', 'true');
        this.form.querySelector<HTMLButtonElement>('[type=submit]')!.disabled = true;
        this.setFeedback(this.registering ? 'Creating your account…' : 'Signing in…');
        try {
            const credentials = {
                email: (this.form.elements.namedItem('username') as HTMLInputElement).value.trim(),
                password: (this.form.elements.namedItem('password') as HTMLInputElement).value
            };
            if (this.registering) {
                if (!this.authentication.register) throw new Error('Registration is unavailable.');
                const signedIn = await this.authentication.register(credentials);
                if (!signedIn) {
                    this.registering = false;
                    this.root.querySelector('[data-forest-account]')!.textContent = 'Create an account';
                    this.form.querySelector<HTMLButtonElement>('[type=submit]')!.innerHTML =
                        'SIGN IN <span aria-hidden="true">→</span>';
                    this.setFeedback('Check your email to confirm the account, then sign in here.');
                    return;
                }
            } else await this.authentication.login(credentials);
            if (!this.authentication.signedIn()) throw new Error('Account session unavailable.');
            if (!this.disposed) {
                this.setAccountState(true);
                this.onEnter();
            }
        } catch {
            if (!this.disposed)
                this.setFeedback(
                    this.registering
                        ? 'We could not create your account. Check your details or try again later.'
                        : 'We could not sign you in. Check your details or try again later.'
                );
        } finally {
            if (!this.disposed && !this.entering) {
                this.busy = false;
                this.root.removeAttribute('aria-busy');
                this.form.querySelector<HTMLButtonElement>('[type=submit]')!.disabled = false;
            }
            if (!this.disposed) (this.form.elements.namedItem('password') as HTMLInputElement).value = '';
        }
    }

    get skipDialogOpen() {
        return this.skipDialog.open;
    }

    private askToSkip() {
        if (this.timeline.state.ready || this.skipDialog.open || this.disposed) return;
        this.onDialog(true);
        this.skipDialog.showModal();
        this.skipDialog.querySelector<HTMLButtonElement>('[data-forest-skip-once]')!.focus({ preventScroll: true });
    }

    setFeedback(message: string) {
        this.feedback.textContent = message;
    }

    setAccountState(signedIn: boolean) {
        if (this.entering) return;
        const configured = Boolean(this.authentication?.configured);
        signedIn = configured && signedIn;
        this.signedIn = signedIn;
        const credentials = this.root.querySelector<HTMLElement>('.forest-credentials')!;
        const account = this.root
            .querySelector<HTMLElement>('[data-forest-account]')!
            .closest('.forest-account') as HTMLElement;
        const username = this.form.elements.namedItem('username') as HTMLInputElement;
        const password = this.form.elements.namedItem('password') as HTMLInputElement;
        const submit = this.form.querySelector<HTMLButtonElement>('[type=submit]')!;

        credentials.hidden = signedIn;
        account.hidden = signedIn || !this.authentication?.register;
        username.required = !signedIn;
        password.required = !signedIn;
        password.minLength = signedIn ? 0 : 8;
        this.root.querySelector<HTMLElement>('[data-forest-session]')!.hidden = !signedIn;
        submit.innerHTML = signedIn
            ? 'ENTER GAME <span aria-hidden="true">→</span>'
            : this.registering
              ? 'CREATE ACCOUNT <span aria-hidden="true">→</span>'
              : 'SIGN IN <span aria-hidden="true">→</span>';
        submit.disabled = false;
        if (signedIn) this.setFeedback('Signed in. Your checkpoints sync to your account.');
        else this.setFeedback('Sign in to continue your story.');
    }

    setSound(state: ForestAudioState, feedback: string) {
        this.audioState = state;
        this.root.dataset.audio = state;
        const enabled = state === 'playing';
        this.sound.textContent = enabled ? 'Mute sound' : 'Enable sound';
        this.sound.setAttribute('aria-pressed', String(enabled));
        this.sound.title = feedback;
        if (state === 'failed') this.setFeedback(feedback);
    }

    project(transform: string | null) {
        this.board.style.transform = transform ?? '';
        this.board.hidden = !transform && !this.root.classList.contains('forest-fallback');
    }

    render(reducedMotion = false) {
        const state = this.timeline.state;
        this.root.dataset.phase = state.phase;
        this.root.dataset.elapsed = state.time.toFixed(3);
        this.root.style.setProperty('--forest-darkness', String(1 - Math.min(1, state.time / 6)));
        this.board.inert = !state.ready;
        this.board.setAttribute('aria-hidden', String(!state.ready));
        this.board.style.opacity = state.time >= 43.2 ? '1' : '0';
        this.skip.hidden = state.ready;
        this.replay.hidden = reducedMotion;
        if (this.caption.textContent !== state.caption) this.caption.textContent = state.caption;
        if (state.ready && !this.ready) {
            this.ready = true;
            const target = this.signedIn
                ? this.form.querySelector<HTMLButtonElement>('[type=submit]')!
                : this.root.querySelector<HTMLInputElement>('#forest-username')!;
            target.focus({ preventScroll: true });
        } else if (!state.ready) this.ready = false;
    }

    destroy() {
        this.disposed = true;
        if (this.skipDialog.open) this.skipDialog.close();
        this.form.reset();
        this.events.abort();
        this.root.remove();
        document.body.classList.remove('forest-active');
    }

    setEntering(entering: boolean) {
        this.entering = entering;
        this.busy = entering;
        this.root.querySelectorAll<HTMLButtonElement>('.forest-wood button').forEach((button) => {
            button.disabled = entering;
        });
        this.form.querySelector<HTMLButtonElement>('[type=submit]')!.hidden = entering;
        if (entering) {
            this.root.setAttribute('aria-busy', 'true');
            this.root.querySelector<HTMLElement>('[data-forest-session]')!.hidden = true;
            this.setFeedback('Opening your story…');
        } else {
            this.root.removeAttribute('aria-busy');
            const feedback = this.feedback.textContent ?? '';
            this.setAccountState(this.authentication.signedIn());
            this.setFeedback(feedback);
        }
    }
}
