import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
    observeForestEntryInterleavings,
    observeForestPreservation
} from '../scripts/verify-checkpoint-login.mjs';

const PROPERTY_SEED = 0x5eedc002;
const PRESERVATION_SEED = 0x5eedc102;

const shuffle = (values, seed) => {
    const result = [...values];
    let state = seed >>> 0;
    for (let i = result.length - 1; i > 0; i--) {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        const j = state % (i + 1);
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
};

const activeAttemptCountsAreBounded = (state) => {
    const current = state.attempts.at(-1);
    return !!current && current.preparations <= 1 && current.sceneEntries <= 1;
};

const isBugCondition = (state) =>
    state.inFlight &&
    (state.authOrSessionControlsVisible ||
        state.enterVisible ||
        state.enterActionable ||
        !state.rootBusy ||
        !activeAttemptCountsAreBounded(state));

const expectedBehavior = (state) =>
    state.inFlight &&
    state.loadingStatusCount === 1 &&
    !state.authOrSessionControlsVisible &&
    !state.enterVisible &&
    !state.enterActionable &&
    state.rootBusy &&
    activeAttemptCountsAreBounded(state);

test('Property 1: Bug Condition - authenticated entry interleavings expose only one guarded loading state', async () => {
    const events = shuffle(
        ['click', 'touch-click', 'keyboard-submit', 'account-ready', 'click', 'keyboard-submit'],
        PROPERTY_SEED
    );
    const observed = await observeForestEntryInterleavings(events);
    const pending = [
        ['after-success', observed.afterSuccess],
        ['after-repeated-triggers', observed.afterRepeatedTriggers],
        ['after-retry-triggers', observed.afterRetryTriggers]
    ];
    const counterexamples = pending
        .filter(([, state]) => isBugCondition(state) && !expectedBehavior(state))
        .map(([phase, state]) => ({ phase, events, state }));
    const failureRecovery = {
        retryActionCount: observed.afterFailure.retryActionCount,
        validSessionRetained: observed.afterFailure.validSessionRetained,
        checkpointBytesUnchanged: observed.afterFailure.checkpointBytes === 'known-checkpoint-bytes'
    };
    const attemptsBounded = observed.afterEntry.attempts.every(
        (attempt) => attempt.preparations <= 1 && attempt.sceneEntries <= 1
    );

    assert.deepEqual(
        { counterexamples, failureRecovery, attemptsBounded },
        {
            counterexamples: [],
            failureRecovery: {
                retryActionCount: 1,
                validSessionRetained: true,
                checkpointBytesUnchanged: true
            },
            attemptsBounded: true
        },
        `seed=${PROPERTY_SEED} counterexample=${JSON.stringify({ counterexamples, failureRecovery, attemptsBounded })}`
    );
});

// **Validates: Requirements 3.1, 3.8**
test('Property 2: Preservation - auth recovery, sign-out, development preview and one entry retry keep both slots intact', async () => {
    const observed = await observeForestPreservation();
    const slots = (state) => ({
        episodeOne: state.checkpointBytes,
        episodeTwo: state.hospitalCheckpointBytes
    });

    assert.equal(observed.afterAuthenticationFailure.validSessionRetained, false);
    assert.equal(observed.afterAuthenticationFailure.signInActionCount, 1);
    assert.match(observed.afterAuthenticationFailure.feedbackText, /could not sign you in/i);
    assert.deepEqual(observed.afterAuthenticationFailure.attempts, []);
    assert.deepEqual(slots(observed.afterAuthenticationFailure), {
        episodeOne: 'known-checkpoint-bytes',
        episodeTwo: 'known-hospital-checkpoint-bytes'
    });

    assert.equal(observed.afterSignOut.validSessionRetained, false);
    assert.equal(observed.afterSignOut.credentialsVisible, true);
    assert.equal(observed.afterSignOut.signInActionCount, 1);
    assert.equal(observed.afterSignOut.authCalls.signOut, 1);
    assert.deepEqual(slots(observed.afterSignOut), slots(observed.afterAuthenticationFailure));

    assert.equal(observed.developmentEntry.inFlight, true);
    assert.deepEqual(observed.developmentEntry.authCalls, { login: 0, register: 0, signOut: 0 });
    assert.deepEqual(observed.developmentEntry.attempts, [{ preparations: 1, sceneEntries: 0 }]);
    assert.equal(observed.developmentFailure.validSessionRetained, false);
    assert.equal(observed.developmentFailure.signInActionCount, 1);
    assert.deepEqual(slots(observed.developmentFailure), slots(observed.afterAuthenticationFailure));

    assert.equal(observed.entryFailure.validSessionRetained, true);
    assert.equal(observed.entryFailure.retryActionCount, 1);
    assert.deepEqual(slots(observed.entryFailure), slots(observed.afterAuthenticationFailure));
    assert.equal(observed.retryPending.attempts.length, 2, `seed=${PRESERVATION_SEED}`);
    assert.equal(observed.retryPending.authCalls.login, 1);
    assert.deepEqual(observed.retryPending.attempts.at(-1), { preparations: 1, sceneEntries: 0 });
    assert.deepEqual(observed.afterRetry.attempts.at(-1), { preparations: 1, sceneEntries: 1 });
    assert.deepEqual(slots(observed.afterRetry), slots(observed.afterAuthenticationFailure));
});