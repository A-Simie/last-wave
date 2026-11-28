import assert from 'node:assert/strict';
import { test } from 'node:test';

import { CHARACTER_COLLISION } from '../src/data/foundation.ts';
import { HOSPITAL_MODELS } from '../src/data/hospitalModels.ts';
import {
    AUDIO_RECORDER,
    CLUE_TOTAL,
    HOSPITAL_CLUES,
    HOSPITAL_ITEMS,
    HOSPITAL_QUEST,
    HOSPITAL_TARGETS,
    MAINTENANCE_NOTE,
    PATIENT_FILE,
    SERVICE_KEYCARD,
    TRANSFER_RECORDING,
    WRISTBAND,
    clueDescription
} from '../src/episodes/episode-02/hospital.ts';
import {
    BREAKER_SWITCHES,
    HOSPITAL_PROPS,
    HOSPITAL_SOLIDS,
    HOSPITAL_SPAWN,
    HOSPITAL_WALLS,
    NOTICE_BOARD,
    SERVICE_DOOR,
    SERVICE_EXIT_STOP,
    isHospitalPosition,
    propFootprint
} from '../src/episodes/episode-02/hospitalLayout.ts';
import { HospitalPower } from '../src/episodes/episode-02/hospitalPower.ts';
import {
    HOSPITAL_SAVE_STORAGE_KEY,
    HOSPITAL_SAVE_VERSION,
    HospitalSaveSystem,
    createHospitalEntrySnapshot,
    createHospitalStartSnapshot,
    isHospitalSnapshot,
    validateHospitalSave
} from '../src/episodes/episode-02/HospitalState.ts';
import { InventorySystem } from '../src/systems/InventorySystem.ts';
import { QuestSystem } from '../src/systems/QuestSystem.ts';
import { SAVE_STORAGE_KEY, SAVE_VERSION, validateSaveState } from '../src/systems/SaveSystem.ts';

const storage = () => {
    const entries = new Map();
    return {
        entries,
        getItem: (key) => entries.get(key) ?? null,
        setItem: (key, value) => entries.set(key, value),
        removeItem: (key) => entries.delete(key)
    };
};
const clone = (value) => JSON.parse(JSON.stringify(value));
const complete = () => ({
    ...createHospitalStartSnapshot(),
    quest: { questId: HOSPITAL_QUEST.id, completedObjectiveIds: HOSPITAL_QUEST.objectives.map(({ id }) => id) },
    inventory: {
        itemIds: [WRISTBAND, PATIENT_FILE, TRANSFER_RECORDING, SERVICE_KEYCARD, AUDIO_RECORDER, MAINTENANCE_NOTE].map(
            ({ id }) => id
        )
    },
    power: ['security', 'door']
});

test('South Ward clues are numbered, unique and keep observation separate from uncertainty', () => {
    assert.deepEqual(
        HOSPITAL_CLUES.map(({ number }) => number),
        [1, 2, 3]
    );
    assert.equal(CLUE_TOTAL, 10);
    for (const clue of HOSPITAL_CLUES) {
        for (const field of ['title', 'found', 'summary', 'observed', 'uncertain', 'nextStep', 'reaction'])
            assert.ok(clue[field].trim().length > 10, `${clue.id}.${field}`);
        assert.ok(clue.body.length > 2);
        const text = clueDescription(clue);
        assert.match(text, new RegExp(`CLUE 0${clue.number} OF 10`));
        assert.match(text, /What you saw:/);
        assert.match(text, /What doesn’t fit:/);
    }
    assert.equal(new Set(HOSPITAL_ITEMS.map(({ id }) => id)).size, HOSPITAL_ITEMS.length);
    assert.equal(HOSPITAL_ITEMS.filter(({ kind }) => kind === 'clue').length, 3);
    assert.doesNotThrow(() => new InventorySystem(HOSPITAL_ITEMS));
});

test('the hospital quest is free-order, targets real interactions and completes once', () => {
    const quest = new QuestSystem(HOSPITAL_QUEST);
    const targets = Object.values(HOSPITAL_TARGETS);
    for (const { event } of HOSPITAL_QUEST.objectives) assert.ok(targets.includes(event.targetId));
    assert.equal(quest.state.order, 'any');
    // Investigation evidence is free-order; duplicates are not accepted.
    assert.equal(quest.handle({ type: 'interaction', targetId: HOSPITAL_TARGETS.file }), true);
    assert.equal(quest.handle({ type: 'interaction', targetId: HOSPITAL_TARGETS.file }), false);
    for (const { event } of HOSPITAL_QUEST.objectives) quest.handle(event);
    assert.equal(quest.state.status, 'completed');
});

test('breaker panel restores security and door, while the ward lights overload harmlessly', () => {
    const power = new HospitalPower();
    let changes = 0;
    power.onChange = () => changes++;
    assert.equal(power.flip('lights'), 'overload');
    assert.equal(power.flip('lights'), 'overload');
    assert.equal(power.restored, false);
    assert.equal(power.flip('door'), 'restored');
    assert.equal(power.flip('door'), 'already');
    assert.equal(power.restored, false);
    assert.equal(power.flip('security'), 'restored');
    assert.equal(power.restored, true);
    assert.deepEqual(power.snapshot, ['security', 'door']);
    assert.equal(changes, 2);
    assert.deepEqual(new HospitalPower(['door', 'security']).snapshot, ['security', 'door']);
});

test('layout: spawn is clear, walls enclose the ward and every prop has a believable footprint', () => {
    assert.equal(isHospitalPosition(HOSPITAL_SPAWN), true);
    assert.equal(isHospitalPosition([HOSPITAL_SPAWN[0], 4, HOSPITAL_SPAWN[2]]), false, 'ceiling clearance');
    assert.equal(isHospitalPosition([-5, 1.05, 3]), false, 'outside the ward');
    assert.equal(isHospitalPosition([0.2, 1.05, 3]), false, 'inside the west wall');
    assert.equal(isHospitalPosition([29.6, 1.05, 6.5]), false, 'inside the closed service door');
    assert.equal(isHospitalPosition([15, 1.05, 6.5]), true, 'corridor');
    assert.ok(HOSPITAL_WALLS.length > 20);
    assert.ok(HOSPITAL_SOLIDS.includes(SERVICE_DOOR));
    assert.ok(HOSPITAL_SOLIDS.includes(SERVICE_EXIT_STOP));
    const names = HOSPITAL_SOLIDS.map(({ name }) => name);
    assert.equal(new Set(names).size, names.length, 'unique solid names');
    for (const prop of HOSPITAL_PROPS) {
        const [w, h, d] = propFootprint(prop.id, prop.yaw);
        assert.ok(w > 0.1 && d > 0.1 && h > 0.2 && w < 3 && d < 3 && h < 2.2, `${prop.name} ${w} ${h} ${d}`);
        assert.ok(HOSPITAL_MODELS[prop.id], prop.id);
    }
    // Every doorway must be wide enough for the 0.8 m character box with margin.
    const lintels = HOSPITAL_WALLS.filter(({ name }) => name.includes('lintel'));
    assert.equal(lintels.length, 6);
    for (const { size } of lintels) assert.ok(Math.max(size[0], size[2]) >= 1.19);
    assert.ok(2 * CHARACTER_COLLISION.halfExtents[0] < 1.19);
});

test('layout: the three clue stations and the exit are reachable from the spawn', () => {
    // Breadth-first search over a 0.2 m grid with the character box against every solid.
    const step = 0.2;
    const key = (x, z) => `${Math.round(x / step)},${Math.round(z / step)}`;
    const seen = new Set([key(HOSPITAL_SPAWN[0], HOSPITAL_SPAWN[2])]);
    const queue = [[HOSPITAL_SPAWN[0], HOSPITAL_SPAWN[2]]];
    while (queue.length) {
        const [x, z] = queue.shift();
        for (const [dx, dz] of [
            [step, 0],
            [-step, 0],
            [0, step],
            [0, -step]
        ]) {
            const nx = x + dx;
            const nz = z + dz;
            const id = key(nx, nz);
            if (seen.has(id) || !isHospitalPosition([nx, HOSPITAL_SPAWN[1], nz])) continue;
            seen.add(id);
            queue.push([nx, nz]);
        }
    }
    const reaches = (x, z) => {
        for (let r = 0; r <= 1.6; r += step)
            for (let a = 0; a < 360; a += 15)
                if (seen.has(key(x + r * Math.cos((a * Math.PI) / 180), z + r * Math.sin((a * Math.PI) / 180))))
                    return true;
        return false;
    };
    const stations = {
        bed: [3.0, 1.35],
        wardDesk: [12.5, 0.65],
        securityDesk: [20.0, 0.65],
        noticeBoard: [NOTICE_BOARD.position[0], NOTICE_BOARD.position[2]],
        exit: [SERVICE_DOOR.position[0], SERVICE_DOOR.position[2]],
        ...Object.fromEntries(BREAKER_SWITCHES.map(({ id, position }) => [id, [position[0], position[2]]]))
    };
    for (const [name, [x, z]] of Object.entries(stations)) assert.ok(reaches(x, z), `${name} is reachable`);
    assert.ok(seen.size > 800, `walkable cells ${seen.size}`);
});

test('hospital snapshots enforce evidence/progress invariants', () => {
    assert.equal(isHospitalSnapshot(createHospitalStartSnapshot()), true);
    assert.equal(isHospitalSnapshot(complete()), true);
    const mutate = (change) => {
        const value = clone(complete());
        change(value);
        return isHospitalSnapshot(value);
    };
    assert.equal(
        mutate((s) => (s.inventory.itemIds = s.inventory.itemIds.filter((id) => id !== WRISTBAND.id))),
        false,
        'wristband objective without its clue'
    );
    assert.equal(
        mutate((s) => (s.power = ['security'])),
        false,
        'power objective needs both circuits'
    );
    assert.equal(
        mutate((s) => (s.inventory.itemIds = s.inventory.itemIds.filter((id) => id !== SERVICE_KEYCARD.id))),
        false,
        'recording grants the keycard'
    );
    assert.equal(
        mutate((s) => {
            s.quest.completedObjectiveIds = ['exit'];
            s.inventory.itemIds = [];
            s.power = [];
        }),
        false,
        'the exit objective needs every other objective'
    );
    assert.equal(
        mutate((s) => (s.playerPosition = [-3, 1.05, 3])),
        false
    );
    assert.equal(
        mutate((s) => (s.inventory.itemIds = [...s.inventory.itemIds, 'unknown-item'])),
        false
    );
    assert.equal(
        mutate((s) => (s.power = ['door', 'door'])),
        false
    );
    const early = createHospitalStartSnapshot();
    assert.equal(
        isHospitalSnapshot({
            ...early,
            quest: { questId: HOSPITAL_QUEST.id, completedObjectiveIds: ['recording'] },
            inventory: { itemIds: [TRANSFER_RECORDING.id, SERVICE_KEYCARD.id, AUDIO_RECORDER.id] },
            power: []
        }),
        false,
        'the monitor needs security power'
    );
    // Free exploration: file first, with only the evidence it grants.
    assert.equal(
        isHospitalSnapshot({
            ...early,
            quest: { questId: HOSPITAL_QUEST.id, completedObjectiveIds: ['file'] },
            inventory: { itemIds: [PATIENT_FILE.id] }
        }),
        true
    );
});

test('Episode 2 uses its own checkpoint slot and never touches Episode 1 saves', () => {
    assert.notEqual(HOSPITAL_SAVE_STORAGE_KEY, SAVE_STORAGE_KEY);
    assert.equal(SAVE_VERSION, 5, 'Episode 1 save contract is unchanged');
    const store = storage();
    store.setItem(SAVE_STORAGE_KEY, '{"episode":"one"}');
    const saves = new HospitalSaveSystem(
        () => store,
        () => 1_793_779_200_000
    );
    assert.equal(saves.load().status, 'missing');
    assert.equal(saves.save(complete()).status, 'ready');
    assert.equal(store.getItem(SAVE_STORAGE_KEY), '{"episode":"one"}');
    const loaded = saves.load();
    assert.equal(loaded.status, 'ready');
    assert.equal(loaded.save.version, HOSPITAL_SAVE_VERSION);
    assert.deepEqual(loaded.save.state.power, ['security', 'door']);
    assert.equal(saves.save({ ...complete(), power: [] }).status, 'invalid');
    assert.equal(saves.load().status, 'ready', 'a rejected write keeps the previous checkpoint');
    store.setItem(HOSPITAL_SAVE_STORAGE_KEY, 'not json');
    assert.equal(saves.load().status, 'invalid');
    store.setItem(HOSPITAL_SAVE_STORAGE_KEY, JSON.stringify({ version: 2, savedAt: 1, state: complete() }));
    assert.equal(saves.load().status, 'incompatible');
    assert.equal(saves.clear(), true);
    assert.equal(store.getItem(SAVE_STORAGE_KEY), '{"episode":"one"}');
    assert.equal(
        validateHospitalSave({ version: 1, savedAt: 1, state: { ...complete(), sceneId: 'foundation' } }).status,
        'incompatible'
    );
    // The Episode 1 validator still rejects a hospital checkpoint instead of misreading it.
    assert.notEqual(validateSaveState({ version: 5, savedAt: 1, state: complete() }).status, 'ready');
});

test('Episode 2 can only be entered from the completed blackout', () => {
    const base = {
        sceneId: 'foundation',
        area: 'beach-arrival',
        playerPosition: [0, 1.04, -25.8],
        wave: 'after-blackout'
    };
    assert.deepEqual(createHospitalEntrySnapshot(base), createHospitalStartSnapshot());
    assert.throws(() => createHospitalEntrySnapshot({ ...base, wave: 'before-wave' }), /after the Episode 1 blackout/);
});
