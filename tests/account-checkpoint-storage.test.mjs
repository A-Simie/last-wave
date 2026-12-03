import assert from 'node:assert/strict';
import { test } from 'node:test';

import { HOSPITAL_SAVE_STORAGE_KEY } from '../src/episodes/episode-02/HospitalState.ts';
import { SAVE_STORAGE_KEY } from '../src/systems/SaveSystem.ts';
import { accountCheckpointStorage } from '../src/systems/accountCheckpointStorage.ts';

test('verified accounts have separate local episode slots and leave legacy bytes intact', () => {
    const values = new Map([
        [SAVE_STORAGE_KEY, 'legacy-one'],
        [HOSPITAL_SAVE_STORAGE_KEY, 'legacy-two']
    ]);
    const storage = {
        getItem: (key) => values.get(key) ?? null,
        setItem: (key, value) => values.set(key, value),
        removeItem: (key) => values.delete(key)
    };
    const a = accountCheckpointStorage(storage, 'account-a');
    const b = accountCheckpointStorage(storage, 'account-b');
    for (const key of [SAVE_STORAGE_KEY, HOSPITAL_SAVE_STORAGE_KEY]) {
        assert.equal(a.getItem(key), null);
        a.setItem(key, 'a');
        assert.equal(b.getItem(key), null);
        b.setItem(key, 'b');
        a.removeItem(key);
        assert.equal(b.getItem(key), 'b');
    }
    assert.equal(values.get(SAVE_STORAGE_KEY), 'legacy-one');
    assert.equal(values.get(HOSPITAL_SAVE_STORAGE_KEY), 'legacy-two');
    assert.throws(() => accountCheckpointStorage(storage, null), /sign in/i);
});
