import type { FoundationSnapshot } from '../scenes/FoundationState';

import type { SaveState, SaveSystem } from './SaveSystem';

type Boundary = 'episode-01:beach-arrival' | 'episode-01:after-blackout';

export const createEpisodeOneCheckpointWriter = (
    saves: Pick<SaveSystem, 'save'>,
    sync: (save: SaveState) => Promise<void> | null
) => {
    const completed = new WeakMap<object, Set<Boundary>>();
    const save = (snapshot: FoundationSnapshot) => {
        const result = saves.save(snapshot);
        return { result, cloud: result.status === 'ready' ? sync(result.save) : null };
    };

    return {
        save,
        automatic(scene: object, boundary: Boundary, snapshot: FoundationSnapshot) {
            const boundaries = completed.get(scene) ?? new Set<Boundary>();
            if (boundaries.has(boundary)) return;
            const expectedWave = boundary === 'episode-01:after-blackout' ? 'after-blackout' : 'before-wave';
            if (snapshot.area !== 'beach-arrival' || snapshot.wave !== expectedWave) return;
            const outcome = save(snapshot);
            if (outcome.result.status === 'ready') {
                boundaries.add(boundary);
                completed.set(scene, boundaries);
            }
            return outcome;
        }
    };
};
