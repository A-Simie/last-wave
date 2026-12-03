import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { PLAYER_SPAWN } from '../src/data/foundation.ts';
import { SIGNAL_CHECK_QUEST } from '../src/data/quests.ts';
import { BEACH_QUEST } from '../src/episodes/episode-01/beach.ts';
import { BEACH_PASSES, ENTRY_QUEST } from '../src/episodes/episode-01/entry.ts';
import { BEACH_ARRIVAL_SPAWN } from '../src/episodes/episode-01/entryLayout.ts';
import { OPENING_QUEST, STARTER_BAG } from '../src/episodes/episode-01/opening.ts';
import { WAVE_WARNING } from '../src/episodes/episode-01/wave.ts';
import { EVACUATION_GATES } from '../src/episodes/episode-01/waveLayout.ts';
import { WaveProgress } from '../src/episodes/episode-01/WaveProgress.ts';
import { createBeachArrivalSnapshot, isFoundationSnapshot } from '../src/scenes/FoundationState.ts';
import { createEpisodeOneCheckpointWriter } from '../src/systems/EpisodeOneCheckpoint.ts';
import { SAVE_STORAGE_KEY, SAVE_VERSION, SaveSystem } from '../src/systems/SaveSystem.ts';

const PROPERTY_SEED = 0x5eedc001;
const gameSource = readFileSync(new URL('../src/core/Game.ts', import.meta.url), 'utf8');

const quest = (definition, count = definition.objectives.length) => ({
    questId: definition.id,
    completedObjectiveIds: definition.objectives.slice(0, count).map(({ id }) => id)
});

const tidelineBeforeArrival = () => ({
    sceneId: 'foundation',
    area: 'tideline',
    playerPosition: [...PLAYER_SPAWN],
    quest: quest(SIGNAL_CHECK_QUEST, 0),
    inventory: { itemIds: [STARTER_BAG.id, BEACH_PASSES.id] },
    opening: quest(OPENING_QUEST),
    entry: quest(ENTRY_QUEST, ENTRY_QUEST.objectives.length - 1),
    beach: quest(BEACH_QUEST, 0),
    wave: 'before-wave'
});

const beachBeforeWave = () => ({
    ...createBeachArrivalSnapshot(tidelineBeforeArrival()),
    playerPosition: [...BEACH_ARRIVAL_SPAWN],
    beach: quest(BEACH_QUEST),
    wave: 'before-wave'
});

const storage = () => {
    const entries = new Map();
    let writes = 0;
    return {
        get writes() {
            return writes;
        },
        resetWrites() {
            writes = 0;
        },
        getItem: (key) => entries.get(key) ?? null,
        setItem: (key, value) => {
            writes++;
            entries.set(key, value);
        },
        removeItem: (key) => entries.delete(key)
    };
};

const duplicateCount = (seed) => {
    const next = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return 2 + (next % 7);
};

const boundaryIsWired = (boundary, startMarker, endMarker) => {
    const start = gameSource.indexOf(startMarker);
    const end = gameSource.indexOf(endMarker, start + startMarker.length);
    const block = start >= 0 && end > start ? gameSource.slice(start, end) : '';
    return block.includes(boundary);
};

const isBugCondition = ({ boundary, localWriteCount, loaded }) =>
    ['episode-01:beach-arrival', 'episode-01:after-blackout'].includes(boundary) &&
    (localWriteCount !== 1 || loaded?.version !== SAVE_VERSION);

const expectedBehavior = ({ boundary }, result) => {
    if (result.localWriteCount !== 1 || result.loaded?.version !== SAVE_VERSION) return false;
    if (boundary === 'episode-01:beach-arrival')
        return (
            result.loaded.state.area === 'beach-arrival' &&
            result.loaded.state.wave === 'before-wave' &&
            result.loaded.state.entry.completedObjectiveIds.length === ENTRY_QUEST.objectives.length &&
            result.loaded.state.playerPosition.every((value, index) => value === BEACH_ARRIVAL_SPAWN[index])
        );
    return result.loaded.state.area === 'beach-arrival' && result.loaded.state.wave === 'after-blackout';
};

test('Property 1: Bug Condition - committed beach arrival automatically replaces prior slot exactly once', () => {
    const local = storage();
    const saves = new SaveSystem(
        () => local,
        () => 1_800_000_000_001
    );
    const prior = tidelineBeforeArrival();
    assert.equal(isFoundationSnapshot(prior), true);
    assert.equal(saves.save(prior).status, 'ready');
    const priorBytes = local.getItem(SAVE_STORAGE_KEY);
    local.resetWrites();

    const committed = createBeachArrivalSnapshot(prior);
    assert.equal(isFoundationSnapshot(committed), true);
    const callbacks = duplicateCount(PROPERTY_SEED);
    const wired = boundaryIsWired('episode-01:beach-arrival', "if (arrival.kind === 'beach')", 'arrival.ready = true');
    const writer = createEpisodeOneCheckpointWriter(saves, () => null);
    const scene = {};
    if (wired) for (let i = 0; i < callbacks; i++) writer.automatic(scene, 'episode-01:beach-arrival', committed);

    const loaded = saves.load();
    const result = {
        callbacks,
        localWriteCount: local.writes,
        priorBytesRetained: local.getItem(SAVE_STORAGE_KEY) === priorBytes,
        loaded: loaded.status === 'ready' ? loaded.save : null
    };
    const input = { boundary: 'episode-01:beach-arrival' };
    assert.equal(isBugCondition({ ...input, localWriteCount: 0, loaded: null }), true);
    assert.ok(
        expectedBehavior(input, result),
        `seed=${PROPERTY_SEED} counterexample=${JSON.stringify({
            callbacks,
            localWriteCount: result.localWriteCount,
            priorBytesRetained: result.priorBytesRetained,
            loadedArea: result.loaded?.state.area,
            loadedPosition: result.loaded?.state.playerPosition
        })}`
    );
});

test('Property 1: Bug Condition - wave completion saves after-blackout before continuation is actionable', () => {
    const local = storage();
    const saves = new SaveSystem(
        () => local,
        () => 1_800_000_000_002
    );
    const prior = beachBeforeWave();
    assert.equal(isFoundationSnapshot(prior), true);
    assert.equal(saves.save(prior).status, 'ready');
    const priorBytes = local.getItem(SAVE_STORAGE_KEY);
    local.resetWrites();

    const progress = new WaveProgress();
    const writer = createEpisodeOneCheckpointWriter(saves, () => null);
    const callbacks = [];
    const wired = boundaryIsWired(
        'episode-01:after-blackout',
        'scene.beach.wave.onStateChange',
        'scene.beach.audio.setMuted'
    );
    progress.onStateChange = (state) => {
        callbacks.push(state.phase);
        if (wired && state.phase === 'complete')
            writer.automatic(progress, 'episode-01:after-blackout', { ...prior, wave: progress.checkpoint });
    };
    assert.equal(progress.start(true), true);
    assert.equal(progress.finishCutscene(WAVE_WARNING.id), true);
    for (const { position } of EVACUATION_GATES) progress.update(0.1, position);
    for (let i = 0; i < 105; i++) progress.update(0.1, prior.playerPosition);
    for (let i = 0; i < duplicateCount(PROPERTY_SEED + 1); i++) progress.onStateChange(progress.state);

    assert.equal(progress.state.phase, 'complete');
    assert.equal(progress.checkpoint, 'after-blackout');
    const loaded = saves.load();
    const result = {
        localWriteCount: local.writes,
        priorBytesRetained: local.getItem(SAVE_STORAGE_KEY) === priorBytes,
        continuationActionable: progress.state.phase === 'complete',
        callbackPhases: callbacks,
        loaded: loaded.status === 'ready' ? loaded.save : null
    };
    const input = { boundary: 'episode-01:after-blackout' };
    assert.equal(isBugCondition({ ...input, localWriteCount: 0, loaded: null }), true);
    assert.ok(
        expectedBehavior(input, result),
        `seed=${PROPERTY_SEED + 1} counterexample=${JSON.stringify({
            localWriteCount: result.localWriteCount,
            priorBytesRetained: result.priorBytesRetained,
            continuationActionable: result.continuationActionable,
            loadedWave: result.loaded?.state.wave,
            callbackPhases: result.callbackPhases
        })}`
    );
});

const PRESERVATION_SEED = 0x5eedc102;

test('a blocked automatic write retains the last slot and leaves the boundary retryable', async () => {
    const local = storage();
    let blocked = false;
    const saves = new SaveSystem(() => ({
        ...local,
        setItem(key, value) {
            if (blocked) throw new Error('Storage blocked');
            local.setItem(key, value);
        }
    }));
    const prior = tidelineBeforeArrival();
    assert.equal(saves.save(prior).status, 'ready');
    const bytes = local.getItem(SAVE_STORAGE_KEY);
    const scene = {};
    const cloud = [];
    const writer = createEpisodeOneCheckpointWriter(saves, async (save) => cloud.push(save));
    const candidate = createBeachArrivalSnapshot(prior);
    blocked = true;
    assert.equal(writer.automatic(scene, 'episode-01:beach-arrival', candidate).result.status, 'unavailable');
    assert.equal(local.getItem(SAVE_STORAGE_KEY), bytes);
    assert.deepEqual(cloud, []);
    blocked = false;
    const retry = writer.automatic(scene, 'episode-01:beach-arrival', candidate);
    assert.equal(retry.result.status, 'ready');
    await retry.cloud;
    assert.equal(cloud.length, 1);
    assert.equal(writer.automatic(scene, 'episode-01:beach-arrival', candidate), undefined);
});
const sourceBlock = (startMarker, endMarker) => {
    const start = gameSource.indexOf(startMarker);
    const end = gameSource.indexOf(endMarker, start + startMarker.length);
    assert.ok(start >= 0 && end > start, `${startMarker} block is present`);
    return gameSource.slice(start, end);
};

// **Validates: Requirements 3.1, 3.3, 3.4, 3.9**
test('Property 2: Preservation - checkpoint orchestration stays local-first and live wards bypass local or account slots', async () => {
    const events = [];
    const entries = new Map();
    const local = {
        getItem: (key) => entries.get(key) ?? null,
        setItem: (key, value) => {
            events.push('local');
            entries.set(key, value);
        },
        removeItem: (key) => entries.delete(key)
    };
    const saves = new SaveSystem(
        () => local,
        () => 1_800_000_000_100
    );
    const prior = tidelineBeforeArrival();
    assert.equal(saves.save(prior).status, 'ready');
    const priorBytes = entries.get(SAVE_STORAGE_KEY);
    events.length = 0;

    const cloud = async () => {
        events.push('cloud');
        throw new Error('account unavailable');
    };
    const writer = createEpisodeOneCheckpointWriter(saves, cloud);
    const persistOutsideWard = async (candidate) => {
        const { result, cloud: request } = writer.save(candidate);
        await request?.catch(() => undefined);
        return result;
    };

    const committed = createBeachArrivalSnapshot(prior);
    const saved = await persistOutsideWard(committed);
    assert.equal(saved.status, 'ready');
    assert.deepEqual(events, ['local', 'cloud'], `seed=${PRESERVATION_SEED}`);
    assert.equal(saves.load().status, 'ready');
    assert.equal(saves.load().save.state.area, 'beach-arrival');

    const fallbackBytes = entries.get(SAVE_STORAGE_KEY);
    events.length = 0;
    const rejected = await persistOutsideWard({ ...committed, playerPosition: [0, -100, 0] });
    assert.equal(rejected.status, 'invalid');
    assert.deepEqual(events, []);
    assert.equal(entries.get(SAVE_STORAGE_KEY), fallbackBytes);

    let seed = PRESERVATION_SEED >>> 0;
    for (const event of ['replay', 'checkpoint-load', 'quest-update', 'movement', 'dialogue']) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const before = entries.get(SAVE_STORAGE_KEY);
        const writes = events.length;
        const loaded = saves.load();
        assert.equal(loaded.status, 'ready', `seed=${PRESERVATION_SEED} event=${event}`);
        assert.equal(entries.get(SAVE_STORAGE_KEY), before);
        assert.equal(events.length, writes);
    }

    const saveBlock = sourceBlock('const saveCheckpoint = () => {', 'const loadCheckpoint = async () => {');
    const loadBlock = sourceBlock('const loadCheckpoint = async () => {', 'const deleteCheckpoint = async () => {');
    const deleteBlock = sourceBlock('const deleteCheckpoint = async () => {', 'const startOpening = () => {');
    const replayBlock = sourceBlock('const replayWave = (replay: boolean) => {', 'const startStory = () => {');
    const arrivalBlock = sourceBlock('if (arrival) {', 'if (transitioning) return;');

    const localSave = saveBlock.indexOf('episodeOneCheckpoint.save(scene.getSnapshot())');
    assert.ok(localSave >= 0);
    assert.ok(saveBlock.indexOf('if (scene.hospital?.online)') < localSave);
    assert.ok(loadBlock.indexOf('if (scene?.hospital?.online)') < loadBlock.indexOf('saves.load()'));
    assert.ok(deleteBlock.indexOf('if (scene?.hospital?.online)') < deleteBlock.indexOf('saves.clear()'));
    for (const [block, marker] of [
        [saveBlock, 'if (scene.hospital?.online)'],
        [loadBlock, 'if (scene?.hospital?.online)'],
        [deleteBlock, 'if (scene?.hospital?.online)']
    ]) {
        const guardStart = block.indexOf(marker);
        const guardEnd = block.indexOf('return;', guardStart) + 'return;'.length;
        const guard = block.slice(guardStart, guardEnd);
        assert.doesNotMatch(
            guard,
            /onlineAccount|saveCheckpoint\(|loadCheckpoint\(|deleteCheckpoint\(|saves\.(save|load|clear)/
        );
    }
    assert.doesNotMatch(replayBlock, /episode-01:beach-arrival|episode-01:after-blackout/);
    assert.doesNotMatch(loadBlock, /episode-01:beach-arrival|episode-01:after-blackout/);
    const candidateBuilt = arrivalBlock.indexOf('createBeachArrivalSnapshot');
    const sceneCommitted = arrivalBlock.indexOf("scenes.load('foundation-scene'", candidateBuilt);
    const sceneBound = arrivalBlock.indexOf('bindScene()', sceneCommitted);
    assert.ok(candidateBuilt >= 0 && sceneCommitted > candidateBuilt && sceneBound > sceneCommitted);
    const automaticBoundary = arrivalBlock.indexOf('episode-01:beach-arrival');
    if (automaticBoundary >= 0) assert.ok(automaticBoundary > sceneBound);

    const liveMessages = [
        'This live investigation is retained by the ward server',
        'Leave the live ward before loading a local checkpoint',
        'Your local checkpoint is preserved during live play'
    ];
    for (const message of liveMessages) assert.ok(gameSource.includes(message));
    assert.notEqual(priorBytes, fallbackBytes);
});
