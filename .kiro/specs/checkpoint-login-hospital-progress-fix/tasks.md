# Implementation Plan

## Overview

The playable route includes automatic Episode One checkpoints, Supabase-gated entry, and in-memory ward reconnection. This spec also records a proposed explicit progress contract for ward snapshots. The remaining properties exercise that follow-up and browser acceptance.

## Tasks

- [x] 1. Record bug-condition exploration and preservation properties for the checkpoint, account entry, and ward contracts.
    - _Requirements: 1.1–1.5, 3.1–3.6_
    - Shipped behavior is covered by [checkpoint orchestration](../../../tests/checkpoint-orchestration.test.mjs) and [hospital authority](../../../tests/hospital-pair.test.mjs). [Browser entry](../../../tests/browser/forest-entry-state.test.mjs) and [ward contract checks](../../../tests/follow-up) have named commands in [verification](../../../docs/TASKS.md#run-verification).
- [x] 2. Save Episode One automatically at committed beach arrival and completed blackout.
    - _Requirements: 2.1, 2.2, 3.1–3.3, 3.9_
    - `EpisodeOneCheckpoint.ts` guards repeat writes. The local slot commits before account sync. A focused browser run observed an `after-blackout` save without a manual save action.
- [x] 3. Gate entry on a verified account and guard the loading transition.
    - _Requirements: 2.3, 3.8_
    - `OnlineAccount`, `ForestLogin`, and `ForestEntrance` own provider validation, guarded entry, and retry. The dedicated browser interleaving checks remain part of verification.
- [x] 4. Point patients to the restricted file after they inspect the toe tags.
    - _Requirements: 2.4_
    - The phone asks the authoritative room for the next prerequisite. The radio also uses the accepted tags. The release test covers both roles on every floor.
- [ ] 5. Extend ward snapshots with completed-floor records and a monotonic progress revision.
    - _Requirements: 2.5, 2.6, 3.4–3.7_
    - The current room tracks the playable route and restores its in-memory state on reconnect. The added cross-floor projection and revision-aware reply properties describe a follow-up API contract.
- [ ] 6. Verify browser entry interleavings and run the ward contract checks after implementation.
    - _Requirements: 2.3–2.6, 3.1–3.9_
    - [Current verification results](../../../docs/TASKS.md)
