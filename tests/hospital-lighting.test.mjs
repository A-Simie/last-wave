import assert from 'node:assert/strict';
import { test } from 'node:test';

import { hospitalLampLevel } from '../src/episodes/episode-02/hospitalLighting.ts';
test('faulty lights dim independently without rapid full blackouts; reduced motion is steady', () => {
    for (let lamp = 0; lamp < 36; lamp++) {
        const values = Array.from({ length: 1800 }, (_, i) => hospitalLampLevel(i / 60, lamp));
        assert.ok(Math.min(...values) >= 0.2);
        assert.ok(Math.max(...values) <= 1);
        assert.ok(Math.max(...values) - Math.min(...values) > 0.35);
        for (let i = 1; i < values.length; i++) assert.ok(Math.abs(values[i] - values[i - 1]) < 0.03);
        assert.equal(hospitalLampLevel(30, lamp, true), hospitalLampLevel(2, lamp, true));
    }
    assert.notEqual(hospitalLampLevel(1.2, 0), hospitalLampLevel(1.2, 1));
});
