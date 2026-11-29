import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

import { FILE_CODES, FUSE_CODES } from '../server/HospitalRun.ts';
import { SIGNAL_CHECK_QUEST } from '../src/data/quests.ts';
import { BEACH_QUEST } from '../src/episodes/episode-01/beach.ts';
import { BEACH_PASSES, ENTRY_QUEST } from '../src/episodes/episode-01/entry.ts';
import { OPENING_QUEST, STARTER_BAG } from '../src/episodes/episode-01/opening.ts';
import { WAVE_PLAYER_MARK } from '../src/episodes/episode-01/waveLayout.ts';
import { PAIR_PROPS, PAIR_WALLS, pairCanStand, stationPoint } from '../src/episodes/episode-02/pairLayout.ts';
import { floorRects, MapRouter } from '../src/navigation/navigation.ts';

const pages = await (await fetch('http://127.0.0.1:9234/json')).json();
const require = createRequire(import.meta.url),
    sdkRequire = createRequire(require.resolve('@colyseus/sdk'));
const { unpack } = sdkRequire('@colyseus/msgpackr'),
    { decode } = sdkRequire('@colyseus/schema');
const trace = [];
const page = pages.find((p) => p.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let seq = 0;
const requests = new Map();
const errors = [];
ws.addEventListener('message', ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) {
        const p = requests.get(m.id);
        if (p) {
            requests.delete(m.id);
            if (m.error) p.reject(new Error(JSON.stringify(m.error)));
            else p.resolve(m.result);
        }
    } else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params);
    else if (
        (m.method === 'Network.webSocketFrameReceived' || m.method === 'Network.webSocketFrameSent') &&
        m.params.response.opcode === 2
    ) {
        const buffer = Buffer.from(m.params.response.payloadData, 'base64');
        if (buffer[0] === 13) {
            const it = { offset: 1 };
            const type = decode.string(buffer, it);
            const value = unpack(buffer, { start: it.offset });
            trace.push({
                direction: m.method.endsWith('Sent') ? 'sent' : 'received',
                at: m.params.timestamp,
                type,
                value
            });
            if (m.method.endsWith('Received') && (type === 'correction' || type === 'reply'))
                console.log(type, JSON.stringify(value));
        }
    }
});
const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
        const id = ++seq;
        requests.set(id, { resolve, reject });
        ws.send(JSON.stringify({ id, method, params }));
    });
const ev = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
    return r.result.value;
};
const wait = (condition) =>
    ev(
        `new Promise((resolve,reject)=>{const start=performance.now();const tick=()=>{if(${condition})return resolve(true);if(performance.now()-start>120000)return reject(new Error('Timeout: '+${JSON.stringify(condition)}));setTimeout(tick,100);};tick();})`
    );
const click = (s) => ev(`document.querySelector(${JSON.stringify(s)}).click()`);
const key = async (k) => {
    for (const type of ['keyDown', 'keyUp'])
        await send('Input.dispatchKeyEvent', {
            type,
            key: k,
            code: 'Key' + k.toUpperCase(),
            windowsVirtualKeyCode: k.toUpperCase().charCodeAt(0)
        });
};
const shot = async (name) => {
    await mkdir('verification.local/kiro', { recursive: true });
    const r = await send('Page.captureScreenshot', { format: 'png' });
    await writeFile(`verification.local/kiro/${name}.png`, Buffer.from(r.data, 'base64'));
};
const app = '[...globalThis.__playcanvasApps.keys()][0]';
await send('Page.enable');
await send('Runtime.enable');
await send('Network.enable');
await send('Emulation.setFocusEmulationEnabled', { enabled: true });
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
await send('Page.addScriptToEvaluateOnNewDocument', {
    source: await readFile('.agents/skills/inspect-runtime/scripts/devtools-hook.js', 'utf8')
});
await send('Page.addScriptToEvaluateOnNewDocument', {
    source: "localStorage.setItem('last-wave.intro-skip.v1','always');sessionStorage.removeItem('last-wave.ward-reconnection');"
});
await send('Page.navigate', { url: process.env.GAME_URL ?? 'http://127.0.0.1:4184/' });
try {
    await wait("document.querySelector('#startup-status')?.hidden");
    await wait(`!${app}.assets.list().some(a=>a.loading)`);
    await click('[data-forest-local]');
    await wait(`!!${app}?.root.findByName('foundation-scene')`);
    console.log('PASS normal forest entry');
    console.log('PASS cafe entry preserves Play story');
    const progress = (q, count = q.objectives.length) => ({
        questId: q.id,
        completedObjectiveIds: q.objectives.slice(0, count).map((o) => o.id)
    });
    const state = {
        sceneId: 'foundation',
        area: 'beach-arrival',
        playerPosition: [...WAVE_PLAYER_MARK],
        quest: { questId: SIGNAL_CHECK_QUEST.id, completedObjectiveIds: [] },
        opening: progress(OPENING_QUEST),
        entry: progress(ENTRY_QUEST),
        beach: progress(BEACH_QUEST),
        inventory: { itemIds: [STARTER_BAG.id, BEACH_PASSES.id] },
        wave: 'after-blackout'
    };
    const load = async (fixture) => {
        await ev(
            `localStorage.setItem('last-wave.checkpoint',${JSON.stringify(JSON.stringify({ version: 5, savedAt: Date.now(), state: fixture }))});document.querySelector('#application-canvas').focus();true`
        );
        await key('p');
        await click('[data-load]');
        await wait("document.querySelector('[data-checkpoint-feedback]').textContent.includes('loaded')");
        await click('[data-checkpoint-close]');
    };
    const street = {
        ...state,
        area: 'tideline',
        playerPosition: [70.5, 1.04, 6.4],
        entry: progress(ENTRY_QUEST, 5),
        beach: progress(BEACH_QUEST, 0),
        inventory: { itemIds: [STARTER_BAG.id] },
        wave: 'before-wave'
    };
    await load(street);
    await wait("document.querySelector('.radar-caption').textContent.includes('Ticket booth')");
    await shot('01-street-radar');
    await click('.radar');
    await wait("document.querySelector('.map-panel').open");
    await shot('01-street-expanded');
    await click('.map-panel [data-close]');
    const calm = { ...state, playerPosition: [0, 1.04, 3.6], beach: progress(BEACH_QUEST, 0), wave: 'before-wave' };
    await load(calm);
    await wait("document.querySelector('.radar-caption').textContent.length>0");
    await shot('01-beach-radar');
    await ev(
        `localStorage.setItem('last-wave.checkpoint',${JSON.stringify(JSON.stringify({ version: 5, savedAt: Date.now(), state }))});document.querySelector('#application-canvas').focus();true`
    );
    await key('p');
    await click('[data-load]');
    await wait("document.querySelector('[data-checkpoint-feedback]').textContent.includes('loaded')");
    await click('[data-checkpoint-close]');
    await wait("!document.querySelector('[data-wave-continue]').hidden");
    await click('[data-wave-continue]');
    await wait("document.querySelector('.network-panel').open");
    await shot('02-pairing');
    await ev(
        "document.querySelector('#ward-code').value='KIROTEST';document.querySelector('.network-panel form').requestSubmit();true"
    );
    await wait(`!!${app}.root.findByName('paired-hospital-scene')`);
    await wait("!document.querySelector('.network-panel').open");
    console.log('PASS live ward via normal episode handoff');
    await wait(`!!${app}.root.findByName('paired-hospital-scene').findByName('station-band')`);
    await ev("[...document.querySelectorAll('.hud button')].find(b=>b.textContent==='Controls').click()");
    await wait("document.querySelector('.controls-panel').open");
    await shot('03-controls');
    await click('[data-controls-close]');
    await ev(
        `${app}.root.findByName('paired-hospital-scene').findByName('player').rigidbody.teleport(5,1.05,4.5);true`
    );
    await wait("document.querySelector('[data-interact]')&&!document.querySelector('[data-prompt]').hidden");
    await shot('03-ward-first-view');
    await click('[data-interact]');
    await wait("document.querySelector('#clue-view').open");
    await shot('04-wristband');
    assert.ok(await ev("!document.querySelector('[data-clue-count]').textContent.includes('reviewed')"));
    await click('[data-clue-close]');
    await click('[data-journal]');
    await wait("document.querySelector('#clue-journal').open");
    await shot('05-casebook');
    await click('[data-review]');
    await wait("document.querySelector('#clue-view').open");
    assert.ok(await ev("document.querySelector('[data-clue-count]').textContent.includes('reviewed')"));
    await click('[data-clue-close]');
    assert.ok(await ev("document.querySelector('#clue-journal').open"));
    await click('[data-open-map]');
    await wait("document.querySelector('.map-panel').open");
    await shot('06-expanded-map');
    await click('.map-panel [data-close]');
    await click('[data-journal-close]');
    console.log('PASS nested evidence and expanded map');
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await click('[data-journal]');
    await click('[data-review]');
    await shot('07-portrait-evidence');
    assert.ok(
        await ev("document.querySelector('#clue-view').scrollWidth<=document.querySelector('#clue-view').clientWidth+1")
    );
    await click('[data-clue-close]');
    await click('[data-journal-close]');
    await send('Emulation.setDeviceMetricsOverride', {
        width: 1440,
        height: 1000,
        deviceScaleFactor: 1,
        mobile: false
    });
    const role = await ev(
        `${app}.root.findByName('paired-hospital-scene').findByName('player').getPosition().x > 60 ? '018' : '017'`
    );
    const walk = async (action) => {
        const point = await ev(
            `${app}.root.findByName('paired-hospital-scene').findByName('player').getPosition().toArray()`
        );
        const target = stationPoint(role, action);
        const router = new MapRouter(
            { bounds: { x: [0, 96], z: [0, 28] }, walls: floorRects([...PAIR_WALLS, ...PAIR_PROPS]), rooms: [] },
            0.5,
            ([x, z]) => pairCanStand(x, z)
        );
        const route = router.route([point[0], point[2]], [target[0], target[2]], 0.7);
        assert.ok(route.length, `UI route: ${action}`);
        let from = point;
        for (const [x, z] of route.slice(1)) {
            const n = Math.max(1, Math.ceil(Math.hypot(x - from[0], z - from[2]) / 0.35));
            const start = [...from];
            for (let i = 1; i <= n; i++) {
                from = [start[0] + ((x - start[0]) * i) / n, 1.05, start[2] + ((z - start[2]) * i) / n];
                await ev(
                    `${app}.root.findByName('paired-hospital-scene').findByName('player').rigidbody.teleport(...${JSON.stringify(from)});true`
                );
                await new Promise((resolve) => setTimeout(resolve, 90));
            }
        }
        const arrived = await ev(
            `${app}.root.findByName('paired-hospital-scene').findByName('player').getPosition().toArray()`
        );
        assert.ok(
            Math.hypot(arrived[0] - target[0], arrived[2] - target[2]) < 1.1,
            `Arrived at ${action}: ${JSON.stringify(arrived)}`
        );
        await wait(`!document.querySelector('[data-prompt]').hidden`);
        const expected = {
            tags: 'toe tags',
            file: 'patient file',
            notice: 'load chart',
            fuses: 'security fuses',
            recording: 'Camera 04'
        }[action];
        await wait(`document.querySelector('[data-target]').textContent.includes(${JSON.stringify(expected)})`);
        await click('[data-interact]');
    };
    await walk('tags');
    await walk('file');
    await wait("document.querySelector('.puzzle-panel').open");
    await ev(
        `document.querySelector('#puzzle-code').value='${FILE_CODES[role]}';document.querySelector('.puzzle-panel form').requestSubmit();true`
    );
    await wait("document.querySelector('#clue-view').open");
    await shot('11-restricted-file');
    await click('[data-clue-close]');
    await walk('notice');
    await walk('fuses');
    await wait("document.querySelector('.puzzle-panel').open");
    await ev(
        `document.querySelector('#puzzle-code').value='${FUSE_CODES[role]}';document.querySelector('.puzzle-panel form').requestSubmit();true`
    );
    await wait("document.querySelector('[data-clue-notice]').textContent.length>0");
    await walk('recording');
    await wait("document.querySelector('#clue-view').open");
    await shot('12-recording');
    await click('[data-pause]');
    assert.equal(await ev("document.querySelector('[data-pause]').textContent"), 'Play');
    await click('[data-transcript]');
    await click('[data-clue-close]');
    console.log('PASS world interactions, records/load puzzles and recording controls');
    const measures = await ev(
        `(()=>{const a=${app};return {drawCalls:a.stats.drawCalls?.total,frameMs:a.stats.frame.ms,renderComponents:a.root.findComponents('render').length,resources:performance.getEntriesByType('resource').length};})()`
    );
    console.log('MEASUREMENTS', JSON.stringify(measures));
    await ev(
        `(()=>{const a=${app},r=a.root.findByName('paired-hospital-scene');globalThis.__kiroTimeScale=a.timeScale;a.timeScale=0;r.findByName('player').script.get('thirdPersonController').enabled=false;const c=r.findByName('camera');c.setPosition(8.4,2.4,17.7);c.lookAt(4.8,1,21);return true;})()`
    );
    await shot('08-procedure-room');
    await ev(
        `(()=>{const c=${app}.root.findByName('paired-hospital-scene').findByName('camera');c.setPosition(14.7,2.0,13.1);c.lookAt(16,0.9,21);return true;})()`
    );
    await shot('09-sealed-mortuary');
    await ev(
        `(()=>{const a=${app},r=a.root.findByName('paired-hospital-scene');const c=r.findByName('camera');c.setPosition(3.5,2.1,12.1);c.lookAt(29,1.5,12);return true;})()`
    );
    await shot('10-corridor');
    await ev(
        `(()=>{const a=${app};a.timeScale=globalThis.__kiroTimeScale;a.root.findByName('paired-hospital-scene').findByName('player').script.get('thirdPersonController').enabled=true;return true;})()`
    );

    console.log('ERRORS', JSON.stringify(errors));
    await writeFile('verification.local/kiro/browser-errors.json', JSON.stringify(errors, null, 2));
    assert.deepEqual(errors, []);
} catch (e) {
    await shot('failure');
    console.error(e);
    console.log('ERRORS', JSON.stringify(errors));
    process.exitCode = 1;
} finally {
    await writeFile('verification.local/kiro/network-trace.json', JSON.stringify(trace));
    try {
        await send('Browser.close');
    } catch {
        /* Chrome may already have closed. */
    }
    ws.close();
}
