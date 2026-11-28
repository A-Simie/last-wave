import type { FoundationSnapshot } from '../../scenes/FoundationState.ts';
import { isInventorySnapshot } from '../../systems/InventorySystem.ts';
import type { InventorySnapshot } from '../../systems/InventorySystem.ts';
import { isQuestSnapshot } from '../../systems/QuestSystem.ts';
import type { QuestSnapshot } from '../../systems/QuestSystem.ts';

import {
    AUDIO_RECORDER,
    HOSPITAL_ITEMS,
    HOSPITAL_QUEST,
    PATIENT_FILE,
    SERVICE_KEYCARD,
    TRANSFER_RECORDING,
    WRISTBAND
} from './hospital.ts';
import { HOSPITAL_SPAWN, isHospitalPosition } from './hospitalLayout.ts';
import { isPoweredBreakerList } from './hospitalPower.ts';
import type { PoweredBreakerId } from './hospitalPower.ts';

/**
 * Episode 2 checkpoint. It lives in its own storage slot and version history so the Episode 1 checkpoint
 * (`last-wave.checkpoint`, version 5) keeps loading byte-for-byte and can never be overwritten from the hospital.
 */
export const HOSPITAL_SCENE_ID = 'hospital';
export const HOSPITAL_SAVE_STORAGE_KEY = 'last-wave.episode2.checkpoint';
export const HOSPITAL_SAVE_VERSION = 1;

export type HospitalSnapshot = {
    readonly sceneId: typeof HOSPITAL_SCENE_ID;
    readonly area: 'south-ward';
    readonly playerPosition: readonly [number, number, number];
    readonly quest: QuestSnapshot;
    readonly inventory: InventorySnapshot;
    readonly power: readonly PoweredBreakerId[];
};

export type HospitalSaveState = {
    readonly version: typeof HOSPITAL_SAVE_VERSION;
    readonly savedAt: number;
    readonly state: HospitalSnapshot;
};

export type HospitalSaveResult =
    | { readonly status: 'ready'; readonly save: HospitalSaveState }
    | { readonly status: 'missing' | 'invalid' | 'incompatible' | 'unavailable' };

const ITEM_IDS = HOSPITAL_ITEMS.map(({ id }) => id);

export const isHospitalSnapshot = (value: unknown): value is HospitalSnapshot => {
    if (!value || typeof value !== 'object') return false;
    const s = value as Partial<HospitalSnapshot>;
    if (
        s.sceneId !== HOSPITAL_SCENE_ID ||
        s.area !== 'south-ward' ||
        !isHospitalPosition(s.playerPosition) ||
        !isQuestSnapshot(s.quest, HOSPITAL_QUEST) ||
        !isInventorySnapshot(s.inventory, ITEM_IDS) ||
        !isPoweredBreakerList(s.power)
    )
        return false;
    const done = new Set(s.quest.completedObjectiveIds);
    const items = new Set(s.inventory.itemIds);
    const power = new Set(s.power);
    // Every objective is awarded in the same step as its evidence, so the two must agree.
    if (done.has('wristband') !== items.has(WRISTBAND.id)) return false;
    if (done.has('file') !== items.has(PATIENT_FILE.id)) return false;
    if (done.has('recording') !== items.has(TRANSFER_RECORDING.id)) return false;
    if (
        items.has(SERVICE_KEYCARD.id) !== done.has('recording') ||
        items.has(AUDIO_RECORDER.id) !== done.has('recording')
    )
        return false;
    // The monitor needs security power; the exit needs the keycard and door power; completion needs everything.
    if (done.has('recording') && !power.has('security')) return false;
    if (done.has('power') !== (power.has('security') && power.has('door'))) return false;
    if (done.has('exit') && (done.size !== HOSPITAL_QUEST.objectives.length || !items.has(SERVICE_KEYCARD.id)))
        return false;
    // The maintenance note is an optional notice-board pickup with no ordering requirement.
    return true;
};

export const copyHospitalSnapshot = (s: HospitalSnapshot): HospitalSnapshot => ({
    sceneId: s.sceneId,
    area: s.area,
    playerPosition: [...s.playerPosition],
    quest: { questId: s.quest.questId, completedObjectiveIds: [...s.quest.completedObjectiveIds] },
    inventory: { itemIds: [...s.inventory.itemIds] },
    power: [...s.power]
});

export const createHospitalStartSnapshot = (): HospitalSnapshot => ({
    sceneId: HOSPITAL_SCENE_ID,
    area: 'south-ward',
    playerPosition: [...HOSPITAL_SPAWN],
    quest: { questId: HOSPITAL_QUEST.id, completedObjectiveIds: [] },
    inventory: { itemIds: [] },
    power: []
});

/** Episode 2 can only be entered from the finished Episode 1 blackout. */
export const createHospitalEntrySnapshot = (episodeOne: FoundationSnapshot): HospitalSnapshot => {
    if (episodeOne.wave !== 'after-blackout') throw new Error('Episode 2 begins after the Episode 1 blackout.');
    return createHospitalStartSnapshot();
};

export const validateHospitalSave = (value: unknown): HospitalSaveResult => {
    if (!value || typeof value !== 'object') return { status: 'invalid' };
    const save = value as Partial<HospitalSaveState> & { version?: number };
    if (!Number.isInteger(save.version) || Number(save.version) < 1) return { status: 'invalid' };
    if (save.version! > HOSPITAL_SAVE_VERSION) return { status: 'incompatible' };
    const state = save.state as Partial<HospitalSnapshot> | undefined;
    if (typeof state?.sceneId === 'string' && state.sceneId !== HOSPITAL_SCENE_ID) return { status: 'incompatible' };
    if (
        typeof save.savedAt !== 'number' ||
        !Number.isSafeInteger(save.savedAt) ||
        save.savedAt < 0 ||
        save.savedAt > 8.64e15 ||
        !isHospitalSnapshot(state)
    )
        return { status: 'invalid' };
    return {
        status: 'ready',
        save: { version: HOSPITAL_SAVE_VERSION, savedAt: save.savedAt, state: copyHospitalSnapshot(state) }
    };
};

type CheckpointStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export class HospitalSaveSystem {
    private readonly getStorage: () => CheckpointStorage;
    private readonly now: () => number;

    constructor(getStorage: () => CheckpointStorage, now: () => number = Date.now) {
        this.getStorage = getStorage;
        this.now = now;
    }

    load(): HospitalSaveResult {
        let raw: string | null;
        try {
            raw = this.getStorage().getItem(HOSPITAL_SAVE_STORAGE_KEY);
        } catch {
            return { status: 'unavailable' };
        }
        if (raw === null) return { status: 'missing' };
        if (raw.length > 8_192) return { status: 'invalid' };
        try {
            return validateHospitalSave(JSON.parse(raw));
        } catch {
            return { status: 'invalid' };
        }
    }

    save(state: HospitalSnapshot): HospitalSaveResult {
        const result = validateHospitalSave({ version: HOSPITAL_SAVE_VERSION, savedAt: this.now(), state });
        if (result.status !== 'ready') return result;
        try {
            this.getStorage().setItem(HOSPITAL_SAVE_STORAGE_KEY, JSON.stringify(result.save));
            return result;
        } catch {
            return { status: 'unavailable' };
        }
    }

    clear(): boolean {
        try {
            this.getStorage().removeItem(HOSPITAL_SAVE_STORAGE_KEY);
            return true;
        } catch {
            return false;
        }
    }
}
