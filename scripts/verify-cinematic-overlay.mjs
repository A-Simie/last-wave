import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { forestSignInExpression } from './verification-account.mjs';

const output = path.resolve('verification.local/cinematic-overlay');
await mkdir(output, { recursive: true });
await writeFile(
    path.join(output, 'harness.html'),
    `<!doctype html><html><head><link rel="stylesheet" href="/src/ui/game.css"><link rel="stylesheet" href="/src/ui/halloween.css"></head><body><div style="position:fixed;inset:0;background:repeating-conic-gradient(#69816a 0% 25%,#c5b38f 0% 50%) 0/160px 160px"></div><script type="module">
import { CutscenePanel } from '/src/ui/CutscenePanel.ts';
import { installModalFamily } from '/src/ui/modalFamily.ts';
installModalFamily();
const panel = new CutscenePanel(()=>{},()=>{},()=>{},()=>{},()=>{});
panel.muted = true;
const state = {cutsceneId:'opening',title:'The Last Normal Day',setting:'Cafe',index:0,totalCount:2,beat:{id:'friends',speaker:'You',text:'This heat is actually ridiculous. Even the fan is tired.',shot:'friends'}};
window.verifyBeat = (kind) => { panel.render({...state,automatic:kind==='wave',beat:{...state.beat,id:kind==='broadcast'?'broadcast':'friends'}}); if(kind==='broadcast')panel.renderMedia({phase:'playing',caption:'What do rising temperatures mean for us,',muted:true,musicFailed:false}); };
window.verifyBeat('friends');
window.verifyMenu = () => {panel.render(null);const d=document.createElement('dialog');d.className='journal-panel';d.innerHTML='<h2>Casebook</h2><p>Evidence remains readable.</p>';document.body.append(d);d.showModal();};
window.verifyTransition = () => {document.querySelector('.journal-panel').close();const d=document.createElement('dialog');d.className='transition-panel';d.innerHTML='<h2>Loading</h2>';document.body.append(d);d.showModal();};
window.harnessReady = true;
</script></body></html>`
);
const profile = await mkdtemp(path.join(tmpdir(), 'last-wave-cinematic-'));
const chrome = spawn(
    process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    [
        '--headless=new',
        '--mute-audio',
        '--disable-extensions',
        '--remote-debugging-port=9236',
        `--user-data-dir=${profile}`,
        'about:blank'
    ],
    { windowsHide: true, stdio: 'ignore' }
);
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
let socket,
    sequence = 0;
const pending = new Map();
const issues = [];
const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
        const id = ++sequence;
        const timer = setTimeout(() => {
            pending.delete(id);
            reject(new Error('CDP timeout: ' + method));
        }, 20000);
        pending.set(id, { resolve, reject, timer });
        socket.send(JSON.stringify({ id, method, params }));
    });
const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
    return r.result.value;
};
const shot = async (name) => {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    await writeFile(path.join(output, name + '.png'), Buffer.from(r.data, 'base64'));
};
try {
    let pages;
    for (let i = 0; i < 60; i++) {
        try {
            pages = await (await fetch('http://127.0.0.1:9236/json')).json();
            if (pages.some((p) => p.type === 'page')) break;
        } catch {
            pages = undefined;
        }
        await delay(200);
    }
    assert.ok(pages?.length, 'isolated Chrome started');
    socket = new WebSocket(pages.find((p) => p.type === 'page').webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
        socket.onopen = resolve;
        socket.onerror = reject;
    });
    socket.onmessage = ({ data }) => {
        const m = JSON.parse(data);
        if (m.id) {
            const p = pending.get(m.id);
            if (!p) return;
            clearTimeout(p.timer);
            pending.delete(m.id);
            if (m.error) p.reject(m.error);
            else p.resolve(m.result);
        } else if (m.method === 'Runtime.exceptionThrown') issues.push(m.params);
    };
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Page.navigate', {
        url: new URL(
            'verification.local/cinematic-overlay/harness.html',
            process.env.GAME_URL ?? 'http://127.0.0.1:5186/'
        ).href
    });
    for (let i = 0; i < 100; i++) {
        if (await evaluate('window.harnessReady===true')) break;
        await delay(100);
    }
    assert.equal(await evaluate('window.harnessReady'), true, JSON.stringify(issues));
    const results = [];
    for (const [name, width, height] of [
        ['desktop', 1440, 900],
        ['portrait', 390, 844],
        ['landscape', 844, 390]
    ]) {
        await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
        for (const beat of ['friends', 'broadcast', 'wave']) {
            await evaluate(`window.verifyBeat('${beat}')`);
            await delay(60);
            const result = await evaluate(
                `(()=>{const d=document.querySelector('.cutscene-panel'),s=getComputedStyle(d),b=getComputedStyle(d,'::backdrop'),t=getComputedStyle(document.querySelector('#cutscene-text')),r=d.getBoundingClientRect();return {decorated:d.hasAttribute('data-modal-family'),stamp:!!d.querySelector('.modal-stamp'),background:s.backgroundColor,image:s.backgroundImage,blur:b.backdropFilter,backdrop:b.backgroundColor,padding:s.padding,border:s.borderTopWidth,width:r.width,height:r.height,text:t.color,nextHidden:d.querySelector('[data-cutscene-next]').hidden};})()`
            );
            assert.equal(result.decorated, false);
            assert.equal(result.stamp, false);
            assert.equal(result.background, 'rgba(0, 0, 0, 0)');
            assert.equal(result.image, 'none');
            assert.equal(result.blur, 'none');
            assert.equal(result.backdrop, 'rgba(0, 0, 0, 0)');
            assert.equal(result.padding, '0px');
            assert.equal(result.border, '0px');
            assert.equal(result.width, width);
            assert.equal(result.height, height);
            assert.equal(result.text, 'rgb(52, 46, 34)');
            assert.equal(result.nextHidden, beat === 'wave');
            results.push({ name, beat, ...result });
            await shot(name + '-' + beat);
        }
    }
    await evaluate('window.verifyMenu()');
    await delay(60);
    assert.equal(await evaluate("document.querySelector('.journal-panel').dataset.modalFamily"), 'halloween');
    assert.notEqual(
        await evaluate("getComputedStyle(document.querySelector('.journal-panel'),'::backdrop').backdropFilter"),
        'none'
    );
    await evaluate('window.verifyTransition()');
    await delay(60);
    assert.equal(
        await evaluate("getComputedStyle(document.querySelector('.transition-panel')).backgroundColor"),
        'rgb(0, 0, 0)'
    );
    assert.deepEqual(issues, []);
    if (process.env.VERIFY_GAME === '1') {
        const waitFor = async (expression) => {
            for (let i = 0; i < 600; i++) {
                if (await evaluate(expression)) return;
                await delay(100);
            }
            throw new Error('Game condition timed out: ' + expression);
        };
        await send('Page.addScriptToEvaluateOnNewDocument', {
            source: "localStorage.setItem('last-wave.intro-skip.v1','always');"
        });
        await send('Emulation.setDeviceMetricsOverride', {
            width: 1440,
            height: 900,
            deviceScaleFactor: 1,
            mobile: false
        });
        await send('Emulation.setFocusEmulationEnabled', { enabled: true });
        await send('Page.navigate', { url: process.env.GAME_URL ?? 'http://127.0.0.1:5186/' });
        await waitFor(
            "document.querySelector('#startup-status')?.hidden && !!document.querySelector('[data-forest-form] [type=submit]')"
        );
        await evaluate(forestSignInExpression());
        await evaluate("document.querySelector('[data-forest-form] [type=submit]').click()");
        await waitFor(
            "!!document.querySelector('[data-story]')?.offsetParent && !document.querySelector('#forest-entry') && !document.querySelector('.transition-panel[open]')"
        );
        await evaluate("document.querySelector('[data-story]').click()");
        await waitFor("document.querySelector('#story-opening')?.open");
        assert.equal(
            await evaluate("getComputedStyle(document.querySelector('#story-opening')).backgroundColor"),
            'rgba(0, 0, 0, 0)'
        );
        await shot('actual-game-broadcast');
        await evaluate("document.querySelector('[data-cutscene-next]').click()");
        await waitFor("!document.querySelector('[data-speech]').hidden");
        assert.equal(
            await evaluate("getComputedStyle(document.querySelector('#cutscene-text')).color"),
            'rgb(52, 46, 34)'
        );
        await shot('actual-game-dialogue');
        console.log(
            'PASS actual forest-to-cafe Play story flow: transparent broadcast and readable dialogue over the 3D scene.'
        );
    }
    await writeFile(
        path.join(output, 'results.json'),
        JSON.stringify(
            {
                muted: true,
                realComponents: true,
                results,
                issues,
                limitation: 'Focused UI regression harness; not full 3D story or physical-device acceptance.'
            },
            null,
            2
        )
    );
    console.log(
        'PASS transparent cinematic/dialogue/broadcast/automatic-wave overlays at desktop, portrait and landscape sizes; dark speech text; journal styling and black transitions preserved.'
    );
} finally {
    if (socket?.readyState === WebSocket.OPEN) {
        try {
            await send('Browser.close');
        } catch {
            chrome.kill();
        }
        socket.close();
    }
    chrome.kill();
    for (const p of pending.values()) clearTimeout(p.timer);
}
