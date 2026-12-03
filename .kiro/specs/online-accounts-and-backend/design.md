# Design Document

## Overview

This feature covers account entry, cloud checkpoints, the authoritative ward and the optional server bridge.

## Ownership map

| Area | Owner | Notes |
| --- | --- | --- |
| Account session, cloud checkpoints | `src/networking/OnlineAccount.ts` | Supabase Auth REST plus two RPCs; no SDK dependency |
| Login surface | `src/entry/ForestLogin.ts`, `src/entry/ForestEntrance.ts` | Projected Supabase sign-in form and authenticated scene entry |
| Save orchestration | `src/core/Game.ts` | Local-first ordering, live-room refusal, player-facing wording |
| Episode slots | `src/systems/SaveSystem.ts`, `src/episodes/episode-02/HospitalState.ts` | `last-wave.checkpoint` v5, `last-wave.episode2.checkpoint` v1 |
| Room client | `src/networking/HospitalSession.ts` | Public matchmaking, movement batching, typed fan-out |
| Phone client | `src/networking/HospitalPhone.ts` | Consent, peer lifecycle, text/evidence, teardown |
| Room authority | `server/HospitalRun.ts` | Floors, evidence, movement validation, surge, escape |
| Transport and messages | `server/index.mjs` | Room definition, rate limits, signalling validation, persistence hook |
| Backend bridge | `server/WardApi.mjs` | ICE credentials and room snapshot publishing |
| Database contract | `supabase/migrations/202612010001_player_checkpoints.sql` | Table, RLS policy, two security-invoker functions |

## Account and checkpoint flow

`Game.ts` creates one `OnlineAccount` at startup and keeps a single `accountRestore` promise that login, registration and the Episode One cloud load all await. `configured` is the conjunction of URL and key, so an unconfigured build never reaches the network.

`OnlineAccount` verifies restored credentials with Supabase before activating the user ID. `Game` uses that ID to scope browser checkpoint and live recovery keys. `WardAccount.mjs` validates bearer credentials for room seats, and reconnect checks the same account against Colyseus recovery state.

Writes serialise through an internal queue, so a burst of saves cannot reorder. Checkpoint shape is checked twice: the client rejects a wrong `version` for the episode before sending, and `save_player_checkpoint` repeats the check in SQL with `search_path` pinned to the empty string. The function increments a `revision` column that the client does not read, so there is no cloud conflict detection; that is a deliberate gap recorded in tasks rather than a hidden assumption.

Sessions live in `sessionStorage`, which means sign-in does not survive closing the tab. Local slots live in `localStorage` and remain the offline fallback.

## Room protocol

The room server parses `ALLOWED_ORIGIN` as a comma-separated list of exact HTTP or HTTPS game origins. It checks the list before issuing a seat and again on WebSocket upgrade. A rejected origin receives a readable HTTP 403 in the lobby. `/health` remains available to the host's health checks.

Opening the Episode Two lobby calls `HospitalSession.connect()`. Colyseus fills a public two-seat hospital room. A first `ward` snapshot confirms the socket and a snapshot with both players online releases a new lobby into the scene. Waiting seats are released on cancellation or disconnect. Matched rooms remain locked to their two patients, and `last-wave.ward-reconnection` holds the tab's recovery token. Resuming a matched run requires a fresh snapshot and restores the existing role and floor. Supabase sign-in gates the game client, and Colyseus matches live connections.

State synchronisation uses JSON over `ward` and `phone-state`. `HospitalRun.view` builds a per-client projection and withholds the partner position until both players are gated on the ground floor. The room sends `phone-state` when its serialisation changes. The client checks ward snapshot fields and phone payloads before use.

Inbound messages are limited per second. `move` allows 35, `action` 5, `phone-use` 5, `phone-ice` 3, `phone-signal` 40, `phone-text` 3 with a 400-character cap, `explore` 3 with a 32-character ID cap, `phone-share` 2 for `load-chart` and `transfer-strip`, and `radio` 1 for four predefined responses. Outbound messages include `correction`, `reply`, `explored`, `radio`, `ward`, `phone-state`, `phone-ice`, `phone-signal` and `phone-text`.

Movement authority lives in `HospitalRun.move`, which shares `pairClearSegment` and `insidePairFloor` from `src/episodes/episode-02/pairLayout.ts` with the client geometry, so collision is one definition rather than two. Client interaction radii of 2.6 m and 2.4 m sit inside the server's 2.7 m gate, so a legitimate client action is never corrected by rounding.

## Phone path

`HospitalPhone` receives a send callback wired to `HospitalSession.sendPhone`, so signalling is relayed by the room. Authority is server-side: `usePhone` gates presence on evidence, freshness, distance and a clear segment, and `phonePeer` additionally requires the same floor, so a cross-floor pairing attempt returns null and every dependent message aborts. The client adds its own `readPhoneSignal` validation and restricts the offer role, so neither end trusts the other's payloads.

Text mode engages as soon as both receivers are active. Once microphone access is granted, the client requests ICE once with a request ID that the room echoes. Each client ignores stale ICE replies, announces readiness once capture and ICE are ready, and can acknowledge the other client's first readiness message. Patient 017 creates the offer once both sides are ready. An eight-second ICE deadline covers the room response and the 30-second negotiation deadline starts after both sides are ready. The room uses the private relay bridge when available and otherwise returns configured STUN or host-only ICE.

## Boundaries

Browser code may read `VITE_*` values only. `WARD_API_URL`, `WARD_API_KEY` and `STUN_URLS` are read exclusively in `server/WardApi.mjs`, and `PORT`, `HOST` and `ALLOWED_ORIGIN` only in `server/index.mjs`. The sibling backend is referenced by configuration and documentation, never by an import, so this repository builds and runs without it.

## Verification surfaces

Domain rules: `tests/online-account.test.mjs`, `tests/ward-api.test.mjs`, `tests/hospital-pair.test.mjs`, `tests/hospital-floors.test.mjs`, `tests/hospital-phone.test.mjs`, `tests/hospital.test.mjs`, `tests/save.test.mjs`, `tests/navigation.test.mjs`.

Protocol and browser runs, started manually against isolated servers: `scripts/verify-hospital-multiplayer.mjs` (two live clients), `scripts/verify-hospital-phone.mjs` (native WebRTC with synthetic microphones), `scripts/verify-kiro-ui.mjs` (browser plus a second live client). These are not part of `pnpm test` and their results belong in `docs/TASKS.md` with the command and date.

## Testing Strategy

Use provider, room and bridge contract tests. Confirm hosted reservation, upgrade and room snapshots together before reporting online acceptance.
