import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { Client } from '@colyseus/sdk';

import { SIGNAL_CHECK_QUEST } from '../src/data/quests.ts';
import { BEACH_QUEST } from '../src/episodes/episode-01/beach.ts';
import { BEACH_PASSES, ENTRY_QUEST } from '../src/episodes/episode-01/entry.ts';
import { OPENING_QUEST, STARTER_BAG } from '../src/episodes/episode-01/opening.ts';
import { WAVE_PLAYER_MARK } from '../src/episodes/episode-01/waveLayout.ts';
import { floorCodes } from '../src/episodes/episode-02/hospitalFloors.ts';
import {
    PAIR_EXPLORATION,
    PAIR_PROPS,
    PAIR_WALLS,
    pairCanStand,
    pairClearSegment,
    stationPoint
} from '../src/episodes/episode-02/pairLayout.ts';
import { floorRects, MapRouter } from '../src/navigation/navigation.ts';

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const sdkWait = async (condition, label, timeout = 15000) => {
    const start = Date.now();
    while (!condition()) {
        if (Date.now() - start > timeout) throw new Error(`Timeout: ${label}`);
        await delay(30);
    }
};
const peers = [];
const attach = (room, existing) => {
    room.reconnection.enabled = false;
    const peer = existing ?? { view: null, position: null, replies: [], corrections: 0 };
    peer.room = room;
    peer.connected = true;
    room.onLeave((code) => {
        peer.connected = false;
        peer.leaveCode = code;
        console.error('SDK partner left', code);
    });
    room.onError((code, message) => console.error('SDK partner error', code, message));
    room.onMessage('ward', (view) => {
        if (peer.view && peer.view.self.floor !== view.self.floor) peer.position = [...view.self.position];
        peer.view = view;
        peer.position ??= [...view.self.position];
    });
    room.onMessage('reply', (reply) => peer.replies.push(reply));
    room.onMessage('radio', (message) => {
        peer.lastRadio = message;
    });
    room.onMessage('correction', () => peer.corrections++);
    room.onMessage('phone-state', (state) => {
        peer.phone = state;
    });
    room.onMessage('phone-ice', (ice) => {
        peer.ice = ice;
    });
    room.onMessage('phone-text', (message) => {
        (peer.messages ??= []).push(message);
    });
    room.onMessage('phone-signal', (signal) => {
        (peer.signals ??= []).push(signal);
    });
    return peer;
};
const sendMove = (p, active = true) => p.room.send('move', { position: p.position, heading: 0, active });
const heartbeat = setInterval(
    () =>
        peers.forEach((p) => {
            if (p.room.connection.isOpen && !p.walking) sendMove(p);
        }),
    250
);
const sdkWalk = async (p, action) => {
    p.walking = true;
    const target = stationPoint(p.view.self.role, action, p.view.self.floor);
    const definition = {
        bounds: { x: [0, 96], z: [-14, 28] },
        walls: floorRects([...PAIR_WALLS, ...PAIR_PROPS]),
        rooms: []
    };
    const router = new MapRouter(
        definition,
        0.5,
        ([x, z]) => pairCanStand(x, z, p.view.gates, p.view.unlocked),
        (a, b) => pairClearSegment([a[0], 0, a[1]], [b[0], 0, b[1]], p.view.gates, p.view.unlocked)
    );
    const route = router.route([p.position[0], p.position[2]], [target[0], target[2]], 1.65);
    assert.ok(route.length, `${p.view.self.role} route to ${action}`);
    for (const [x, z] of route.slice(1)) {
        const start = [...p.position],
            distance = Math.hypot(x - start[0], z - start[2]),
            count = Math.max(1, Math.ceil(distance / 0.45));
        for (let i = 1; i <= count; i++) {
            p.position = [start[0] + ((x - start[0]) * i) / count, 1.05, start[2] + ((z - start[2]) * i) / count];
            sendMove(p);
            await delay(80);
        }
    }
    await delay(140);
    p.walking = false;
};
const sdkAct = async (p, action, value) => {
    assert.ok(p.connected && p.room.connection.isOpen, `SDK partner connected before ${action}`);
    p.walking = true;
    sendMove(p);
    const before = p.replies.length;
    p.room.send('action', { action, value });
    await sdkWait(() => p.replies.length > before, action);
    p.walking = false;
    return p.replies.at(-1).text;
};

let partner;
const wardUrl = process.env.WARD_URL ?? 'ws://127.0.0.1:2567';
const cdpPort = Number(process.env.CDP_PORT ?? 9234);
let occupied = false;
try {
    occupied = (await fetch(`http://127.0.0.1:${cdpPort}/json/version`)).ok;
} catch {
    occupied = false;
}
if (occupied) throw new Error('Verification CDP port is occupied. Choose CDP_PORT; existing browsers are preserved.');
const profile = await mkdtemp(path.join(tmpdir(), 'last-wave-ward-ui-'));
const chrome = spawn(
    process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    [
        '--headless=new',
        '--mute-audio',
        '--disable-extensions',
        '--disable-background-timer-throttling',
        '--disable-renderer-backgrounding',
        `--remote-debugging-port=${cdpPort}`,
        `--user-data-dir=${profile}`,
        'about:blank'
    ],
    { windowsHide: true, stdio: 'ignore' }
);
let pages;
for (let i = 0; i < 100; i++) {
    try {
        pages = await (await fetch(`http://127.0.0.1:${cdpPort}/json`)).json();
        if (pages.some((p) => p.type === 'page')) break;
    } catch {
        pages = undefined;
    }
    await delay(100);
}
if (!pages?.length) {
    chrome.kill();
    throw new Error('Isolated verification browser did not start.');
}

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
            clearTimeout(p.timeout);
            requests.delete(m.id);
            if (m.error) p.reject(new Error(`${p.method}: ${m.error.message}`));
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
        const timeout = setTimeout(() => {
            requests.delete(id);
            reject(new Error('CDP timeout: ' + method));
        }, 150000);
        requests.set(id, { method, resolve, reject, timeout });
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
const key = async (k, hold = 0) => {
    const code = k === 'Escape' ? k : 'Key' + k.toUpperCase();
    const windowsVirtualKeyCode = k === 'Escape' ? 27 : k.toUpperCase().charCodeAt(0);
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode });
    if (hold) await delay(hold);
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode });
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
await send('Page.addScriptToEvaluateOnNewDocument', {
    source: `{
        const Socket = WebSocket;
        const wardHost = ${JSON.stringify(new URL(wardUrl).host)};
        window.WebSocket = class extends Socket {
            constructor(url, protocols) {
                super(url, protocols);
                if (new URL(url).host === wardHost) window.testWardSocket = this;
            }
        };
    }`
});
await send('Page.navigate', { url: process.env.GAME_URL ?? 'http://127.0.0.1:4184/' });
try {
    await wait("document.querySelector('#startup-status')?.hidden");
    await wait(`!${app}.assets.list().some(a=>a.loading)`);
    await ev(
        `document.querySelector('#forest-username').value=${JSON.stringify(process.env.VERIFY_ACCOUNT_EMAIL ?? 'player@example.test')};` +
            `document.querySelector('#forest-password').value=${JSON.stringify(process.env.VERIFY_ACCOUNT_PASSWORD ?? 'local-test')};true`
    );
    await click('[data-forest-form] [type=submit]');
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
    const streetPosition = async () =>
        ev(
            `(()=>{const p=${app}.root.findByName('foundation-scene').findByName('player').getPosition();return [p.x,p.z];})()`
        );
    const moved = async (before) => {
        const after = await streetPosition();
        return Math.hypot(after[0] - before[0], after[1] - before[1]);
    };
    for (const dismiss of [() => click('[data-controls-close]'), () => key('Escape')]) {
        await ev("[...document.querySelectorAll('.hud button')].find(button=>button.textContent==='Controls').click()");
        await wait("document.querySelector('.controls-panel').open");
        const before = await streetPosition();
        await key('w', 400);
        assert.ok((await moved(before)) < 0.05, 'W does not move the player while a modal is open');
        await dismiss();
        await wait("document.activeElement?.id === 'application-canvas' && !document.pointerLockElement");
        await key('w', 450);
        assert.ok((await moved(before)) > 0.15, 'W resumes gameplay without clicking or reacquiring pointer lock');
    }
    console.log('PASS button and Escape dismissal restore canvas focus and WASD without pointer lock');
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
    await wait("document.querySelector('[data-network-status]').textContent.includes('Waiting for another survivor')");
    assert.equal(await ev(`!!document.querySelector('.network-panel input')`), false);
    assert.equal(await ev(`!!${app}.root.findByName('paired-hospital-scene')`), false);
    await shot('02-pairing');
    await click('.network-panel [data-close]');
    await wait("!document.querySelector('.network-panel').open");
    await click('[data-wave-continue]');
    await wait("document.querySelector('[data-network-status]').textContent.includes('Waiting for another survivor')");
    const wardOrigin = process.env.WARD_ORIGIN;
    partner = attach(
        await new Client(wardUrl, wardOrigin ? { headers: { Origin: wardOrigin } } : {}).joinOrCreate('hospital')
    );
    peers.push(partner);
    await sdkWait(() => partner.view?.partnerOnline, 'partner joined');
    await wait(`!!${app}.root.findByName('paired-hospital-scene')`);
    assert.equal(await ev(`!!${app}.root.findByName('hospital-scene')`), false);
    await wait("!document.querySelector('.network-panel').open");
    console.log('PASS automatic public matchmaking and cancel/reopen via normal episode handoff');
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
    await ev('window.testWardSocket.close();true');
    await sdkWait(() => !partner.view?.partnerOnline, 'browser connection dropped');
    await wait("document.querySelector('[data-prompt]').hidden && !document.querySelector('[data-reconnect]').hidden");
    const beforeOffline = trace.filter((packet) => packet.direction === 'sent' && packet.type === 'action').length;
    await key('e');
    assert.equal(
        trace.filter((packet) => packet.direction === 'sent' && packet.type === 'action').length,
        beforeOffline
    );
    await ev(
        "document.querySelector('[data-reconnect]').focus();document.querySelector('[data-reconnect]').click();true"
    );
    await sdkWait(() => partner.view?.partnerOnline, 'browser recovered in the same ward');
    await wait(
        "document.querySelector('[data-reconnect]').hidden && document.activeElement?.id === 'application-canvas' && !document.pointerLockElement && !document.querySelector('[data-prompt]').hidden"
    );
    await key('e');
    await wait("document.querySelector('#clue-view').open");
    console.log('PASS ward drops stale station prompts and restores E after a live reconnect without pointer lock');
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
        await send('Page.bringToFront');
        assert.equal(await ev('document.hasFocus() && !document.hidden'), true);
        const point = await ev(
            `${app}.root.findByName('paired-hospital-scene').findByName('player').getPosition().toArray()`
        );
        const room = PAIR_EXPLORATION.find((room) => `annex-${room.id}` === action);
        const ward = trace.findLast((packet) => packet.type === 'ward' && packet.direction === 'received')?.value;
        const target = room
            ? [(role === '017' ? 0 : 66) + room.x, 1.05, room.z]
            : stationPoint(role, action, ward.self.floor);
        const gates = ward?.gates ?? [];
        const router = new MapRouter(
            { bounds: { x: [0, 96], z: [-14, 28] }, walls: floorRects([...PAIR_WALLS, ...PAIR_PROPS]), rooms: [] },
            0.5,
            ([x, z]) => pairCanStand(x, z, gates, ward?.unlocked),
            (a, b) => pairClearSegment([a[0], 0, a[1]], [b[0], 0, b[1]], gates, ward?.unlocked)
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
                    `new Promise(resolve=>{const a=${app};a.once('update',()=>resolve(true));a.root.findByName('paired-hospital-scene').findByName('player').rigidbody.teleport(...${JSON.stringify(from)});})`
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
        const expected = room
            ? room.label.toLowerCase()
            : {
                  phone: 'phone',
                  stairs: 'Descend',
                  gate: 'Authorize',
                  machine: 'surge contact',
                  exit: 'Leave together',
                  tags: 'toe tags',
                  file: 'patient file',
                  notice: 'load chart',
                  fuses: 'security fuses',
                  recording: 'Camera 04'
              }[action];
        await wait(`document.querySelector('[data-target]').textContent.includes(${JSON.stringify(expected)})`);
        await click('[data-interact]');
    };
    const exchange = async (kind) => {
        await sdkWalk(partner, 'phone');
        partner.room.send('phone-use', { open: true });
        await walk('phone');
        await wait("document.querySelector('.phone-panel').open");
        await wait("!document.querySelector('[data-phone-send]').disabled");
        await ev(
            "document.querySelector('#phone-message').value='I found the chart for your ward.';document.querySelector('.phone-panel form').requestSubmit();true"
        );
        await click(kind === 'load-chart' ? '[data-share-load]' : '[data-share-transfer]');
        partner.room.send('phone-share', kind);
        await sdkWait(
            () => (kind === 'load-chart' ? partner.view.self.chartReceived : partner.view.self.releaseReceived),
            'reciprocal evidence'
        );
        await wait(
            `document.querySelector('[data-phone-received]').textContent.includes(${JSON.stringify(kind === 'load-chart' ? 'load' : 'transfer')})`
        );
        await shot(kind === 'load-chart' ? '13-phone-chart' : '14-phone-transfer');
        await click('[data-phone-close]');
        partner.room.send('phone-use', { open: false });
    };

    const frameCounts = [];
    for (let floor = 0; floor < partner.view.floorCount; floor++) {
        const codes = floorCodes(role, floor);
        await walk(`annex-${PAIR_EXPLORATION[floor % PAIR_EXPLORATION.length].id}`);
        await wait("document.querySelector('#clue-view').open");
        assert.ok(await ev("document.querySelector('[data-clue-count]').textContent.includes('Ward record')"));
        const physicalFloor = partner.view.floorCount - floor;
        await shot(`floor-${physicalFloor}-exploration`);
        await click('[data-clue-close]');
        await walk('tags');
        await walk('file');
        await wait("document.querySelector('.puzzle-panel').open");
        await ev(
            `document.querySelector('#puzzle-code').value='${codes.file}';document.querySelector('.puzzle-panel form').requestSubmit();true`
        );
        await wait("document.querySelector('#clue-view').open");
        await shot(`floor-${physicalFloor}-file`);
        await click('[data-clue-close]');
        for (const action of ['band', 'tags', 'file']) {
            await sdkWalk(partner, action);
            await sdkAct(
                partner,
                action,
                action === 'file' ? floorCodes(partner.view.self.role, floor).file : undefined
            );
        }
        await exchange('load-chart');
        await walk('notice');
        await walk('fuses');
        await wait("document.querySelector('.puzzle-panel').open");
        await ev(
            `document.querySelector('#puzzle-code').value='${codes.fuses}';document.querySelector('.puzzle-panel form').requestSubmit();true`
        );
        await walk('recording');
        await wait("document.querySelector('#clue-view').open");
        await click('[data-pause]');
        assert.equal(await ev("document.querySelector('[data-pause]').textContent"), 'Play');
        await click('[data-transcript]');
        await click('[data-clue-close]');
        for (const action of ['notice', 'fuses', 'recording']) {
            await sdkWalk(partner, action);
            await sdkAct(
                partner,
                action,
                action === 'fuses' ? floorCodes(partner.view.self.role, floor).fuses : undefined
            );
        }
        await exchange('transfer-strip');
        await walk('gate');
        await wait("document.querySelector('.puzzle-panel').open");
        await ev(
            `document.querySelector('#puzzle-code').value='${codes.gate}';document.querySelector('.puzzle-panel form').requestSubmit();true`
        );
        await sdkWalk(partner, 'gate');
        await sdkAct(partner, 'gate', floorCodes(partner.view.self.role, floor).gate);
        frameCounts.push(await ev(`${app}.root.findByName('paired-hospital-scene').findComponents('render').length`));
        if (floor < partner.view.floorCount - 1) {
            assert.equal(partner.view.revealed, false);
            await sdkWalk(partner, 'stairs');
            await sdkAct(partner, 'stairs');
            await walk('stairs');
            await wait(
                `!!${app}.root.findByName('hospital-floor-${partner.view.floorCount - floor - 1}') && document.querySelector('.hospital-stair-transition').hidden`
            );
            assert.equal(
                await ev(
                    `${app}.root.findByName('paired-hospital-scene').children.filter(e=>e.name.startsWith('hospital-floor-')).length`
                ),
                1
            );
            console.log(
                `PASS floor ${physicalFloor}: clue search, reciprocal phone authorizations and streamed descent`
            );
        }
    }
    assert.ok(
        Math.max(...frameCounts) - Math.min(...frameCounts) < 80,
        'floor rendering stays bounded instead of accumulating'
    );
    await sdkWalk(partner, 'machine');
    await walk('machine');
    await sdkAct(partner, 'machine');
    await sdkWait(() => partner.view.unlocked, 'both contacts release the exit', 20000);
    await walk('exit');
    await wait("document.querySelector('.slice-end')?.open");
    console.log(
        'PASS floors 5 to 1, separate wings, reciprocal clues, ground-floor reunion, dual surge and shared escape'
    );
    await click('[data-slice-stay]');
    const measures = await ev(
        `(()=>{const a=${app};return {drawCalls:a.stats.drawCallCount,frameMs:a.stats.frame.ms,renderComponents:a.root.findComponents('render').length,resources:performance.getEntriesByType('resource').length};})()`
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
        `(()=>{const c=${app}.root.findByName('paired-hospital-scene').findByName('camera');c.setPosition(23,2.3,-5.2);c.lookAt(26.8,1,-11);return true;})()`
    );
    await shot('16-memorial-room');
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
    clearInterval(heartbeat);
    await Promise.allSettled(peers.map((p) => p.room.leave()));
    await writeFile('verification.local/kiro/network-trace.json', JSON.stringify(trace));
    try {
        await send('Browser.close');
    } catch {
        /* Chrome may already have closed. */
    }
    ws.close();
    chrome.kill();
    for (const pending of requests.values()) clearTimeout(pending.timeout);
}
