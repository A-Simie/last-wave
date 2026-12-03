import '../../src/entry/forest.css';
import { ForestLogin } from '../../src/entry/ForestLogin';

const deferred = () => {
    let resolve!: () => void;
    let reject!: (error: Error) => void;
    const promise = new Promise<void>((accept, fail) => {
        resolve = accept;
        reject = fail;
    });
    return { promise, resolve, reject };
};

const timeline = {
    state: { phase: 'ready', time: 44, ready: true, caption: '', board: 1 },
    skip: () => undefined,
    replay: () => undefined,
    destroy: () => undefined
};

let signedIn = false;
let authentication = deferred();
let preparation = deferred();
let entering = false;
let attempts: { preparations: number; sceneEntries: number }[] = [];
let authCalls = { login: 0, register: 0, signOut: 0 };
let ui: ForestLogin;
let configured = true;

const settle = async () => {
    await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 0));
};

const authenticationPort = () => ({
    get configured() {
        return configured;
    },
    signedIn: () => signedIn,
    login: async () => {
        authCalls.login++;
        await authentication.promise;
        signedIn = true;
    },
    register: async () => {
        authCalls.register++;
        return false;
    },
    signOut: async () => {
        authCalls.signOut++;
        signedIn = false;
    }
});

const beginEntry = async () => {
    if (entering || !signedIn) return;
    entering = true;
    const attempt = { preparations: 1, sceneEntries: 0 };
    attempts.push(attempt);
    ui.setEntering(true);
    const activePreparation = preparation;
    try {
        await activePreparation.promise;
        attempt.sceneEntries++;
    } catch {
        ui.setFeedback('The game could not open. Use the entry button to retry. Your checkpoint is unchanged.');
    } finally {
        entering = false;
        preparation = deferred();
        ui.setEntering(false);
    }
};

const reset = async (mode: 'auth-success' | 'auth-failure' | 'signed-in' | 'unconfigured') => {
    ui?.destroy();
    configured = mode !== 'unconfigured';
    signedIn = mode === 'signed-in';
    authentication = deferred();
    preparation = deferred();
    entering = false;
    attempts = [];
    authCalls = { login: 0, register: 0, signOut: 0 };
    ui = new ForestLogin(
        timeline as never,
        () => {
            void beginEntry();
        },
        () => undefined,
        { alwaysSkip: false, onChoose: () => undefined, onDialog: () => undefined },
        authenticationPort()
    );
    localStorage.setItem('last-wave.checkpoint', 'known-checkpoint-bytes');
    localStorage.setItem('last-wave.episode2.checkpoint', 'known-hospital-checkpoint-bytes');
    await settle();
};

const visible = (element: HTMLElement | null) => !!element && !element.hidden && !element.closest('[hidden]');
const state = () => {
    const submit = ui.root.querySelector<HTMLButtonElement>('[data-forest-form] [type=submit]')!;
    const credentials = ui.root.querySelector<HTMLElement>('.forest-credentials');
    const account = ui.root
        .querySelector<HTMLElement>('[data-forest-account]')
        ?.closest<HTMLElement>('.forest-account');
    const session = ui.root.querySelector<HTMLElement>('[data-forest-session]');
    const feedback = ui.root.querySelector<HTMLElement>('[data-forest-feedback]')!;
    return {
        inFlight: entering,
        authOrSessionControlsVisible: [credentials, account ?? null, session].some(visible),
        credentialsVisible: visible(credentials),
        enterVisible: visible(submit),
        enterActionable: visible(submit) && !submit.disabled,
        rootBusy: ui.root.getAttribute('aria-busy') === 'true',
        loadingStatusCount:
            feedback.getAttribute('role') === 'status' && /opening your story/i.test(feedback.textContent ?? '')
                ? 1
                : 0,
        feedbackText: feedback.textContent ?? '',
        retryActionCount: [...ui.root.querySelectorAll<HTMLButtonElement>('button')].filter(
            (button) => visible(button) && /enter game/i.test(button.textContent ?? '') && !button.disabled
        ).length,
        signInActionCount: [...ui.root.querySelectorAll<HTMLButtonElement>('button')].filter(
            (button) => visible(button) && /sign in/i.test(button.textContent ?? '') && !button.disabled
        ).length,
        signOutActionCount: [...ui.root.querySelectorAll<HTMLButtonElement>('[data-forest-signout]')].filter(visible)
            .length,
        validSessionRetained: signedIn,
        checkpointBytes: localStorage.getItem('last-wave.checkpoint'),
        hospitalCheckpointBytes: localStorage.getItem('last-wave.episode2.checkpoint'),
        authCalls: { ...authCalls },
        attempts: attempts.map((attempt) => ({ ...attempt }))
    };
};

const trigger = async (event: string) => {
    const form = ui.root.querySelector<HTMLFormElement>('[data-forest-form]')!;
    const submit = form.querySelector<HTMLButtonElement>('[type=submit]')!;
    if (event === 'click') submit.click();
    else if (event === 'touch-click') {
        submit.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }));
        submit.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch' }));
        submit.click();
    } else if (event === 'keyboard-submit') {
        submit.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Enter' }));
        form.requestSubmit();
    } else if (event === 'account-ready') ui.setAccountState(true);
    else if (event === 'retry') submit.click();
    else if (event === 'sign-out') ui.root.querySelector<HTMLButtonElement>('[data-forest-signout]')!.click();
    await settle();
};

const startAuthentication = async () => {
    const form = ui.root.querySelector<HTMLFormElement>('[data-forest-form]')!;
    (form.elements.namedItem('username') as HTMLInputElement).value = 'player@example.test';
    (form.elements.namedItem('password') as HTMLInputElement).value = 'long-test-password';
    form.requestSubmit();
    await settle();
};

await reset('auth-success');
Object.assign(globalThis, {
    __entryHarness: {
        reset,
        startAuthentication,
        resolveAuthentication: async () => {
            authentication.resolve();
            await settle();
            await settle();
        },
        rejectAuthentication: async () => {
            authentication.reject(new Error('invalid credentials'));
            await settle();
            await settle();
        },
        trigger,
        rejectPreparation: async () => {
            preparation.reject(new Error('held asset preparation failed'));
            await settle();
            await settle();
        },
        resolvePreparation: async () => {
            preparation.resolve();
            await settle();
            await settle();
        },
        state
    }
});
