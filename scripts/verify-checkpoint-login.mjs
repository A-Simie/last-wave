import { spawn } from 'node:child_process';
import { access, mkdtemp, rm } from 'node:fs/promises';
import { createServer as createNetServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { createServer as createViteServer } from 'vite';

const availablePort = () =>
    new Promise((resolve, reject) => {
        const server = createNetServer();
        server.once('error', reject);
        server.listen(0, '127.0.0.1', () => {
            const address = server.address();
            server.close((error) => (error ? reject(error) : resolve(address.port)));
        });
    });

const findChrome = async () => {
    const candidates = [
        process.env.CHROME_PATH,
        'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
        process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, 'Google', 'Chrome', 'Application', 'chrome.exe'),
        '/usr/bin/google-chrome',
        '/usr/bin/chromium',
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    ].filter(Boolean);
    for (const candidate of candidates) {
        try {
            await access(candidate);
            return candidate;
        } catch {
            continue;
        }
    }
    throw new Error('An installed Chrome executable is required for the isolated entry-state harness.');
};

const waitForPage = async (port) => {
    const deadline = Date.now() + 15000;
    while (Date.now() < deadline) {
        try {
            const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
            const candidates = pages.filter((candidate) => candidate.type === 'page');
            const page =
                candidates.find((candidate) => candidate.url.includes('forest-entry-harness')) ?? candidates[0];
            if (page) return page;
        } catch {
            // Chrome starts serving CDP after the process launches.
        }
        await new Promise((resolve) => setTimeout(resolve, 50));
    }
    throw new Error('The isolated browser did not expose a page in time.');
};

const connect = async (url) => {
    const socket = new WebSocket(url);
    await new Promise((resolve, reject) => {
        socket.addEventListener('open', resolve, { once: true });
        socket.addEventListener('error', reject, { once: true });
    });
    let id = 0;
    const pending = new Map();
    socket.addEventListener('message', ({ data }) => {
        const message = JSON.parse(data);
        if (!message.id) return;
        const request = pending.get(message.id);
        if (!request) return;
        clearTimeout(request.timer);
        pending.delete(message.id);
        if (message.error) request.reject(new Error(JSON.stringify(message.error)));
        else request.resolve(message.result);
    });
    const send = (method, params = {}) =>
        new Promise((resolve, reject) => {
            const requestId = ++id;
            const timer = setTimeout(() => {
                pending.delete(requestId);
                reject(new Error(`Browser command timed out: ${method}`));
            }, 15000);
            pending.set(requestId, { resolve, reject, timer });
            socket.send(JSON.stringify({ id: requestId, method, params }));
        });
    const evaluate = async (expression) => {
        const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
        if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
        return result.result.value;
    };
    return { socket, send, evaluate };
};

const withEntryHarness = async (run) => {
    const root = fileURLToPath(new URL('..', import.meta.url));
    const vitePort = await availablePort();
    const cdpPort = await availablePort();
    const profile = await mkdtemp(join(tmpdir(), 'last-wave-entry-'));
    const harnessUrl = `http://127.0.0.1:${vitePort}/tests/fixtures/forest-entry-harness.html`;
    const vite = await createViteServer({
        root,
        appType: 'mpa',
        envDir: false,
        logLevel: 'error',
        optimizeDeps: { entries: ['tests/fixtures/forest-entry-harness.html'] },
        server: { host: '127.0.0.1', port: vitePort, strictPort: true }
    });
    let browser;
    let cdp;
    try {
        await vite.listen();
        browser = spawn(
            await findChrome(),
            [
                '--headless=new',
                '--mute-audio',
                '--disable-extensions',
                '--disable-background-networking',
                '--no-first-run',
                '--no-default-browser-check',
                `--remote-debugging-port=${cdpPort}`,
                `--user-data-dir=${profile}`,
                harnessUrl
            ],
            { stdio: 'ignore', windowsHide: true }
        );
        const page = await waitForPage(cdpPort);
        cdp = await connect(page.webSocketDebuggerUrl);
        await cdp.send('Runtime.enable');
        await cdp.evaluate(`new Promise((resolve,reject)=>{
            const deadline=performance.now()+10000;
            const poll=()=>{
                if(globalThis.__entryHarness)return resolve(true);
                if(performance.now()>deadline)return reject(new Error('Entry harness timed out'));
                setTimeout(poll,20);
            };
            poll();
        })`);
        return await run(cdp);
    } finally {
        if (cdp) {
            try {
                await cdp.send('Browser.close');
            } catch {
                // The process is closed below when CDP has already disconnected.
            }
            cdp.socket.close();
        }
        if (browser && browser.exitCode === null) {
            const exited = new Promise((resolve) => browser.once('exit', resolve));
            browser.kill();
            await Promise.race([exited, new Promise((resolve) => setTimeout(resolve, 2000))]);
        }
        await vite.close();
        await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    }
};

export const observeForestEntryInterleavings = async (events) =>
    withEntryHarness(async (cdp) => {
        await cdp.evaluate('globalThis.__entryHarness.startAuthentication()');
        await cdp.evaluate('globalThis.__entryHarness.resolveAuthentication()');
        const afterSuccess = await cdp.evaluate('globalThis.__entryHarness.state()');
        for (const event of events) await cdp.evaluate(`globalThis.__entryHarness.trigger(${JSON.stringify(event)})`);
        const afterRepeatedTriggers = await cdp.evaluate('globalThis.__entryHarness.state()');
        await cdp.evaluate('globalThis.__entryHarness.rejectPreparation()');
        const afterFailure = await cdp.evaluate('globalThis.__entryHarness.state()');
        await cdp.evaluate("globalThis.__entryHarness.trigger('retry')");
        for (const event of [...events].reverse())
            await cdp.evaluate(`globalThis.__entryHarness.trigger(${JSON.stringify(event)})`);
        const afterRetryTriggers = await cdp.evaluate('globalThis.__entryHarness.state()');
        await cdp.evaluate('globalThis.__entryHarness.resolvePreparation()');
        const afterEntry = await cdp.evaluate('globalThis.__entryHarness.state()');
        return { afterSuccess, afterRepeatedTriggers, afterFailure, afterRetryTriggers, afterEntry };
    });

export const observeForestPreservation = async () =>
    withEntryHarness(async (cdp) => {
        await cdp.evaluate("globalThis.__entryHarness.reset('auth-failure')");
        await cdp.evaluate('globalThis.__entryHarness.startAuthentication()');
        await cdp.evaluate('globalThis.__entryHarness.rejectAuthentication()');
        const afterAuthenticationFailure = await cdp.evaluate('globalThis.__entryHarness.state()');

        await cdp.evaluate("globalThis.__entryHarness.reset('signed-in')");
        await cdp.evaluate("globalThis.__entryHarness.trigger('sign-out')");
        const afterSignOut = await cdp.evaluate('globalThis.__entryHarness.state()');

        await cdp.evaluate("globalThis.__entryHarness.reset('unconfigured')");
        await cdp.evaluate('globalThis.__entryHarness.startAuthentication()');
        const unconfiguredEntry = await cdp.evaluate('globalThis.__entryHarness.state()');

        await cdp.evaluate("globalThis.__entryHarness.reset('auth-success')");
        await cdp.evaluate('globalThis.__entryHarness.startAuthentication()');
        await cdp.evaluate('globalThis.__entryHarness.resolveAuthentication()');
        await cdp.evaluate('globalThis.__entryHarness.rejectPreparation()');
        const entryFailure = await cdp.evaluate('globalThis.__entryHarness.state()');
        await cdp.evaluate("globalThis.__entryHarness.trigger('retry')");
        const retryPending = await cdp.evaluate('globalThis.__entryHarness.state()');
        await cdp.evaluate('globalThis.__entryHarness.resolvePreparation()');
        const afterRetry = await cdp.evaluate('globalThis.__entryHarness.state()');

        return {
            afterAuthenticationFailure,
            afterSignOut,
            unconfiguredEntry,
            entryFailure,
            retryPending,
            afterRetry
        };
    });
