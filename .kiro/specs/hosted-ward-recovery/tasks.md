# Implementation Plan

## Overview

Trace the failed connection, preserve recoverable rooms, restore keyboard interaction and save the Episode One handoff. The [bug analysis](bugfix.md) and [design](design.md) define the acceptance boundaries.

## Tasks

- [x] 1. Reproduce hosted origin rejection, verify a shared Render ward from the Vercel origin and document the separate `522` response.
    - Render initially returned reservation 200 and upgrade 401. After the origin corrected, two clients using the Vercel origin received paired room snapshots with distinct roles. The later service health check returned 200.
    - _Requirements: 1.1, 1.2, 2.1, 3.4_
- [x] 2. Preserve the recovery token after a temporary outage and clear it on authoritative expiry.
    - `tests/ward-recovery.test.mjs` passed both `522` branches. Hosted disconnect and restart behavior remain deployment checks.
    - _Requirements: 2.2, 3.4_
- [x] 3. Wire automatic Episode One checkpoints at committed beach arrival and blackout.
    - `tests/checkpoint-orchestration.test.mjs` passed both boundaries, duplicate callbacks, blocked storage and local-first ordering.
    - _Requirements: 2.5, 3.3_
- [x] 4. Run Kiro verification, the production build and focused browser checks. Record any remaining hosted limits.
    - The build, scoped lint, muted Chrome WASD and blackout autosave checks, and 17 targeted tests passed. Repository verification stopped on existing lint errors in draft checkpoint/entry fixtures. [Exact results and next action](../../../docs/TASKS.md#hosted-ward-recovery-autosave-and-keyboard-controls-2026-12-03)
    - _Requirements: 2.1, 2.2, 2.3, 2.5, 3.3, 3.4_
- [x] 5. Suspend station prompts and inputs after a ward socket drop and restore them after reconnect.
    - The isolated browser kept the hospital visible, hid the prompt on a forced socket closure, sent no disconnected action and opened the wristband clue with **E** after recovery in the same room. The player separately reported successful two-player live communication and clue sharing.
    - _Requirements: 2.3, 2.4, 3.1, 3.2, 3.4_
