# Implementation Plan

## Overview

The co-op hospital is playable from Episode One’s blackout through the final two-player escape. This spec owns the five-floor investigation and its evidence exchange.

## Tasks

- [x] 1. Pair two eligible players automatically and open the ward after both have joined.
    - _Requirements: 1_
    - The cancellable public lobby and shared-room handshake were exercised by two live clients. [Verification](../../../docs/TASKS.md#episode-two-public-matchmaking-and-ward-voice-2026-12-03)
- [x] 2. Build separate wings, room evidence, and Floor 5 to Floor 1 progression.
    - _Requirements: 2, 3_
    - The client streams one floor at a time from server snapshots. The five-floor walkthrough followed the descent in both roles.
- [x] 3. Implement reciprocal evidence, file and fuse puzzles, transfer authorizations, and personal stairs.
    - _Requirements: 3_
    - The room validates each receiver, clue, and exit action. Tests exercise missing partner evidence and all five floors.
- [x] 4. Implement room-scoped handset voice, text, and evidence.
    - _Requirements: 3, 4_
    - Hosted play confirmed clue delivery. Local media checks exercised both voice consent orders and track cleanup.
- [x] 5. Reveal the pair on the ground floor and require the six-second simultaneous hold.
    - _Requirements: 5_
    - The two-client walkthrough reached the shared exit. The server checks both contacts and cancels interrupted holds.
- [x] 6. Provide navigable horror dressing, reduced-motion lighting, and Shift-to-run.
    - _Requirements: 6, 7_
    - The browser acceptance used synthetic input and captured ward rendering. The separate dressing spec validates solid placement.
- [x] 7. Integrate verified accounts, checkpoint ownership, and the optional Nest bridge.
    - _Requirements: 8_
    - See [online accounts and backend](../online-accounts-and-backend/tasks.md).
- [ ] 8. Validate physical input, representative-device performance, and production TURN.
    - _Requirements: 4, 7, 8_
    - Follow the environment-specific checks in [Verification](../../../docs/TASKS.md#next-validation).
