# Implementation Plan

## Overview

Supabase owns account entry and episode checkpoint persistence. Colyseus owns live hospital progress. The separate NestJS service provides a private room archive and optional TURN credentials.

## Tasks

- [x] 1. Implement Supabase email sign-in, registration, session validation and refresh.
    - _Requirements: 1_
    - Hosted login was exercised with two real test accounts. The [live account bugfix](../live-account-required/tasks.md) covers the localhost and room admission requirements.
- [x] 2. Implement versioned episode saves with Supabase RLS, local backup, and account isolation.
    - _Requirements: 2_
    - The [migration](../../../supabase/migrations/202612010001_player_checkpoints.sql), checkpoint tests, and sync policy cover ownership, payload validation, and protected local slots.
- [x] 3. Implement authoritative Colyseus matchmaking, movement, progress, phone evidence, and reconnect.
    - _Requirements: 3, 4, 6_
    - The paired five-floor route and same-room reconnect were exercised by two clients. [Verification](../../../docs/TASKS.md#episode-two-public-matchmaking-and-ward-voice-2026-12-03)
- [x] 4. Add the server-to-server snapshot and ICE bridge, bounded requests, and server-only credentials.
    - _Requirements: 4, 5, 6_
    - `server/WardApi.mjs` owns the bridge. The [NestJS backend](https://github.com/A-Simie/last-wave-backend) owns the PostgreSQL archive and token issuance. Live room state uses the Colyseus process and its 120-second recovery window.
- [x] 5. Validate origin handling and publish current deployment instructions.
    - _Requirements: 6, 7_
    - Local checks exercised allowlisted and disallowed origins. Hosted sign-in and paired play were observed. [Deployment](../../../docs/DEPLOYMENT.md)
- [ ] 6. Repeat hosted cross-device saves, physical microphone relay, and database acceptance on the target build.
    - _Requirements: 2, 4, 5, 7_
    - [Verification checklist](../../../docs/TASKS.md#next-validation)
