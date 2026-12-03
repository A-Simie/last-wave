import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const output = path.resolve('verification.local/hospital-phone');
const profile = path.join(output, 'chrome-profile');
const port = Number(process.env.PHONE_CDP_PORT ?? 9235);
const game = process.env.GAME_URL ?? 'http://127.0.0.1:5184/';
const chromePath = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
await mkdir(output, { recursive: true });
const harness = String.raw`<!doctype html><html lang="en"><meta charset="utf-8"><title>Last Wave real phone media verification</title><style>body{font:16px system-ui;color:#f2ebdd;background:#10231e;padding:32px}button{padding:16px;margin:8px;border:1px solid #b47c48;background:#203b30;color:inherit}pre{white-space:pre-wrap;line-height:1.6}</style><h1>Two receivers · real browser media</h1><p>Isolated verification with synthetic microphones. Local signaling is simulated; the media connection and RTP statistics are native WebRTC.</p><button id="start">Enable both synthetic microphones</button><pre id="state"></pre><script type="module">
import { HospitalPhone } from '/src/networking/HospitalPhone.ts';
const roles=['017','018'], phones={}, active={'017':false,'018':false}, received={'017':[],'018':[]}, log=[], contexts=[];
const NativeAudioContext=window.AudioContext;
window.AudioContext=new Proxy(NativeAudioContext,{construct(target,args){const context=Reflect.construct(target,args);contexts.push(context);return context;}});
const peerRole=(role)=>role==='017'?'018':'017';
const broadcastState=()=>roles.forEach(role=>phones[role].receive('phone-state',{available:true,localAtPhone:active[role],partnerAtPhone:active[peerRole(role)],role,shareable:role==='017'?['load-chart']:['transfer-strip'],received:received[role]}));
function send(role,type,data){log.push({from:role,type,data});setTimeout(()=>{
if(type==='phone-use'){active[role]=data.open;broadcastState();}
else if(type==='phone-ice')phones[role].receive('phone-ice',{requestId:data.requestId,iceServers:[],relayConfigured:false});
else if(type==='phone-signal'&&active[role]&&active[peerRole(role)])phones[peerRole(role)].receive('phone-signal',{from:role,signal:data});
else if(type==='phone-text'&&active[role]&&active[peerRole(role)])roles.forEach(r=>phones[r].receive('phone-text',{from:role,text:data}));
else if(type==='phone-share'&&active[role]&&active[peerRole(role)]){const other=peerRole(role);received[other].push(data);roles.forEach(r=>phones[r].receive('phone-text',{from:role,text:data==='load-chart'?'Shared load chart: isolate the ward lamps.':'Shared transfer strip: compare the authorization marks.'}));broadcastState();}
},8);}
roles.forEach(role=>{phones[role]=new HospitalPhone((type,data)=>send(role,type,data));document.body.append(phones[role].remoteAudio);phones[role].subscribe(()=>document.querySelector('#state').textContent=roles.map(r=>r+': '+phones[r]?.state.phase+' · '+phones[r]?.state.status).join('\n'));});
const wait=async(condition)=>{const started=performance.now();while(!condition()){if(performance.now()-started>10000)throw new Error('Harness presence timeout');await new Promise(r=>setTimeout(r,20));}};
let saved=[];
const snapshotNative=()=>{saved=roles.map(role=>({role,peer:phones[role].peer,tracks:[...(phones[role].stream?.getTracks()??[]),...(phones[role].remoteAudio.srcObject?.getTracks()??[])]}));};
let nextFirst='018';
document.querySelector('#start').onclick=async()=>{try{roles.forEach(r=>phones[r].open());await wait(()=>roles.every(r=>phones[r].state.localAtPhone&&phones[r].state.partnerAtPhone));window.beforeConsent=roles.map(r=>phones[r].state.microphoneActive);const first=nextFirst;nextFirst=peerRole(first);await phones[first].enableVoice();await wait(()=>phones[first].state.status.includes('Waiting for your partner to enable voice'));await phones[nextFirst].enableVoice();}catch(error){window.harnessError=error.message;}};
window.phoneHarness={phones,log,contexts,snapshotNative,hangup:()=>phones['017'].hangup(),destroy:()=>roles.forEach(r=>phones[r].destroy()),metrics:async()=>Promise.all(roles.map(async role=>{const p=phones[role],stats=p.peer?await p.peer.getStats():new Map();return {role,phase:p.state.phase,status:p.state.status,microphone:p.stream?.getTracks().map(t=>({kind:t.kind,state:t.readyState,enabled:t.enabled}))??[],remote:p.remoteAudio.srcObject?.getTracks().map(t=>({kind:t.kind,state:t.readyState}))??[],connection:p.peer?.connectionState??null,inbound:[...stats.values()].filter(s=>s.type==='inbound-rtp'&&s.kind==='audio').map(s=>({packetsReceived:s.packetsReceived,bytesReceived:s.bytesReceived})),messages:p.state.messages,received:p.state.received};})),cleanup:()=>({phones:roles.map(r=>({role:r,opened:phones[r].state.opened,active:phones[r].state.microphoneActive,sourceCleared:phones[r].remoteAudio.srcObject===null})),saved:saved.map(s=>({role:s.role,peerState:s.peer?.connectionState,tracks:s.tracks.map(t=>t.readyState)})),contexts:contexts.map(c=>c.state)})};
</script></html>`;
await writeFile(path.join(output, 'harness.html'), harness);
let chrome;
let socket;
let browserClosed = false;
const requests = new Map();
const issues = [];
let sequence = 0;
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const request = (method, params = {}) =>
    new Promise((resolve, reject) => {
        const id = ++sequence;
        const timeout = setTimeout(() => {
            requests.delete(id);
            reject(new Error(`CDP timeout: ${method}`));
        }, 30000);
        requests.set(id, { resolve, reject, timeout });
        socket.send(JSON.stringify({ id, method, params }));
    });
const evaluate = async (expression, userGesture = false) => {
    const result = await request('Runtime.evaluate', {
        expression,
        awaitPromise: true,
        returnByValue: true,
        userGesture
    });
    if (result.exceptionDetails)
        throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    return result.result.value;
};
const wait = async (expression, timeout = 45000) => {
    const start = Date.now();
    while (!(await evaluate(expression))) {
        if (Date.now() - start > timeout) throw new Error(`Browser condition timed out: ${expression}`);
        await delay(100);
    }
};
const clickStart = () => evaluate("document.querySelector('#start').click()", true);
const screenshot = async (name) => {
    const shot = await request('Page.captureScreenshot', { format: 'png' });
    await writeFile(path.join(output, `${name}.png`), Buffer.from(shot.data, 'base64'));
};
try {
    let occupied = false;
    try {
        occupied = (await fetch(`http://127.0.0.1:${port}/json/version`)).ok;
    } catch {
        occupied = false;
    }
    if (occupied) throw new Error(`CDP port ${port} is already occupied; choose PHONE_CDP_PORT.`);
    chrome = spawn(
        chromePath,
        [
            '--headless=new',
            '--mute-audio',
            '--use-fake-device-for-media-stream',
            '--use-fake-ui-for-media-stream',
            '--disable-background-timer-throttling',
            '--disable-renderer-backgrounding',
            `--remote-debugging-port=${port}`,
            `--user-data-dir=${profile}`,
            '--window-size=1200,850',
            'about:blank'
        ],
        { windowsHide: true, stdio: 'ignore' }
    );
    let pages;
    for (let i = 0; i < 100; i++) {
        try {
            pages = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
            if (pages.some((p) => p.type === 'page')) break;
        } catch {
            pages = undefined;
        }
        await delay(100);
    }
    const page = pages?.find((p) => p.type === 'page');
    assert.ok(page, 'isolated Chrome started');
    socket = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
        socket.addEventListener('open', resolve, { once: true });
        socket.addEventListener('error', reject, { once: true });
    });
    socket.addEventListener('message', ({ data }) => {
        const message = JSON.parse(data);
        if (message.id) {
            const pending = requests.get(message.id);
            if (pending) {
                clearTimeout(pending.timeout);
                requests.delete(message.id);
                if (message.error) pending.reject(new Error(JSON.stringify(message.error)));
                else pending.resolve(message.result);
            }
        } else if (message.method === 'Runtime.exceptionThrown') issues.push(message.params);
    });
    await request('Page.enable');
    await request('Runtime.enable');
    await request('Page.bringToFront');
    await request('Emulation.setFocusEmulationEnabled', { enabled: true });
    await request('Page.navigate', { url: new URL('verification.local/hospital-phone/harness.html', game).href });
    await wait('!!window.phoneHarness');
    assert.equal(
        await evaluate(
            'phoneHarness.phones["017"].state.microphoneActive || phoneHarness.phones["018"].state.microphoneActive'
        ),
        false
    );
    await clickStart();
    await wait('Object.values(phoneHarness.phones).every(p=>p.state.phase==="connected")');
    assert.deepEqual(await evaluate('window.beforeConsent'), [false, false]);
    await wait('phoneHarness.metrics().then(rows=>rows.every(p=>p.inbound.some(s=>s.packetsReceived>0)))');
    const connection = await evaluate('phoneHarness.metrics()');
    assert.ok(
        connection.every(
            (p) =>
                p.connection === 'connected' &&
                p.microphone.some((t) => t.state === 'live') &&
                p.remote.some((t) => t.state === 'live')
        )
    );
    await evaluate(
        'phoneHarness.phones["017"].sendText("I found your load chart.");phoneHarness.phones["017"].shareEvidence("load-chart");phoneHarness.phones["018"].shareEvidence("transfer-strip");true'
    );
    await wait(
        'phoneHarness.phones["018"].state.received.includes("load-chart") && phoneHarness.phones["017"].state.received.includes("transfer-strip")'
    );
    await wait(
        'Object.values(phoneHarness.phones).every(p=>p.state.messages.some(m=>m.text==="I found your load chart."))'
    );
    await screenshot('connected');
    await evaluate('phoneHarness.snapshotNative();phoneHarness.hangup();true');
    await wait('phoneHarness.cleanup().saved.every(p=>p.peerState==="closed"&&p.tracks.every(t=>t==="ended"))');
    const hangup = await evaluate('phoneHarness.cleanup()');
    assert.ok(hangup.phones.every((p) => !p.active && p.sourceCleared));
    await evaluate('phoneHarness.phones["018"].hangup();true');
    await wait('Object.values(phoneHarness.phones).every(p=>!p.state.partnerAtPhone)');
    await clickStart();
    await wait('Object.values(phoneHarness.phones).every(p=>p.state.phase==="connected")');
    await evaluate('phoneHarness.snapshotNative();true');
    await request('Emulation.setFocusEmulationEnabled', { enabled: false });
    await request('Target.createTarget', { url: 'about:blank' });
    await wait('phoneHarness.cleanup().phones.every(p=>!p.opened&&!p.active&&p.sourceCleared)');
    await wait('phoneHarness.cleanup().saved.every(p=>p.peerState==="closed"&&p.tracks.every(t=>t==="ended"))');
    const focusLoss = await evaluate('phoneHarness.cleanup()');
    assert.ok(focusLoss.contexts.every((state) => state === 'closed'));
    assert.deepEqual(issues, []);
    const report = {
        browser: await request('Browser.getVersion'),
        syntheticDevices: true,
        muted: true,
        actualNativeWebRtc: true,
        connection,
        hangup,
        focusLoss,
        issues,
        limitation:
            'Same-browser local native media verified with synthetic microphones. Real hardware, two physical devices, public-network NAT/TURN and deployment remain unverified. Signaling authorization is simulated here and separately covered by the real Colyseus runner.'
    };
    await writeFile(path.join(output, 'results.json'), JSON.stringify(report, null, 2));
    console.log(
        'PASS native RTCPeerConnection, live synthetic audio tracks and received RTP packets on both receivers'
    );
    console.log('PASS text and reciprocal evidence exchange through authorized harness');
    console.log('PASS hangup and browser focus/background loss close peers, end all tracks and close audio contexts');
} catch (error) {
    if (socket?.readyState === WebSocket.OPEN) {
        try {
            await screenshot('failure');
            await writeFile(
                path.join(output, 'failure.json'),
                JSON.stringify(
                    {
                        error: String(error),
                        issues,
                        harnessError: await evaluate('window.harnessError'),
                        metrics: await evaluate('window.phoneHarness ? phoneHarness.metrics() : null')
                    },
                    null,
                    2
                )
            );
        } catch {
            /* Preserve the original failure if the target has closed. */
        }
    }
    throw error;
} finally {
    if (socket?.readyState === WebSocket.OPEN) {
        try {
            await request('Browser.close');
            browserClosed = true;
        } catch {
            browserClosed = false;
        }
        socket.close();
    }
    for (const pending of requests.values()) {
        clearTimeout(pending.timeout);
        pending.reject(new Error('Browser closed.'));
    }
    requests.clear();
    if (chrome && !browserClosed) chrome.kill();
}
