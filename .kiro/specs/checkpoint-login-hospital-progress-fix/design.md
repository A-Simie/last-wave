# Design Document

## Overview

The game saves automatically at two committed Episode One boundaries and gates entry on verified Supabase accounts. The follow-up contract below extends the existing ward snapshots with explicit progress and ordered feedback.

## Implemented ownership

- `Game.ts` invokes `EpisodeOneCheckpoint.ts` after the beach arrival commits and after the wave reaches completed blackout. The writer deduplicates boundary notifications and writes the local version-5 slot before attempting owner-scoped Supabase persistence.
- `SaveSystem.ts` validates current checkpoints and migrates earlier versions on read. A failed or invalid write retains the previous slot. Episode Two keeps a separate version-1 save format.
- `OnlineAccount.ts` validates sessions. `ForestLogin.ts` and `ForestEntrance.ts` own the guarded loading transition and retry. The account gates both local and hosted entry.
- `HospitalRun.ts` owns floor progress and accepted station actions. `HospitalSession.ts` waits for a fresh snapshot on reconnect. The client streams the active server-selected floor. Browser/account checkpoint commands are disabled inside the live ward.

## Follow-up ward snapshot contract

Record each accepted durable step before acknowledging success. Durable steps are the global wristband, floor tags and file, partner chart, notice and fuses, Camera 04, partner authorization, exit authorization and descent, discovered evidence, reunion, completed surge, and escape. Track completed-floor records separately from the current floor. Repeated or rejected actions preserve accepted progress.

Calculate the first unmet prerequisite from authoritative state. When the band and tags are complete, direct the player to the restricted file. After descent, retain previous completed-floor evidence and calculate guidance for the new floor.

Publish a monotonic progress revision with the authoritative view and associate success feedback with that revision. The client should wait for that view before presenting the success, reject older progress, and accept equal-revision movement updates. On disconnect, clear transient voice/presence, pending feedback, and incomplete holds. Same-room reconnect uses retained server state.

## Verification

- Exercise beach and blackout checkpoint commit, repeat callbacks, failed writes, and local-first ordering.
- Exercise verified entry, in-flight submit interleavings, and retry in an isolated browser.
- Exercise every floor and both roles with generated accepted prefixes, duplicate/rejected actions, same-room reconnect, and out-of-order view/reply fixtures.
- Preserve compatible saves, floor streaming, collision, progression prerequisites, and in-memory reconnect behavior. Use [the task plan](tasks.md) and [verification results](../../../docs/TASKS.md) for current status.
