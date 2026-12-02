# Online Accounts, Cooperative Room and Backend Bridge Design

## Ownership map

| Area | Owner | Notes |
| --- | --- | --- |
| Account session, cloud checkpoints | `src/networking/OnlineAccount.ts` | Supabase Auth REST plus two RPCs; no SDK dependency |
| Login surface | `src/entry/ForestLogin.ts`, `src/entry/ForestAuthentication.ts` | Projected HTML form on the forest sign; dev-only local preview lives here |
| Save orchestration | `src/core/Game.ts` | Local-first ordering, live-room refusal, player-facing wording |
| Episode slots | `src/systems/SaveSystem.ts`, `src/episodes/episode-02/HospitalState.ts` | `last-wave.checkpoint` v5, `last-wave.episode2.checkpoint` v1 |
| Room client | `src/networking/HospitalSession.ts` | Ward-code matchmaking, movement batching, typed fan-out |
| Phone client | `src/networking/HospitalPhone.ts` | Consent, peer lifecycle, text/evidence, teardown |
| Room authority | `server/HospitalRun.ts` | Floors, evidence, movement validation, surge, escape |
| Transport and messages | `server/index.mjs` | Room definition, rate limits, signalling validation, persistence hook |
| Backend bridge | `server/WardApi.mjs` | ICE credentials and room snapshot publishing |
| Database contract | `supabase/migrations/202612010001_player_checkpoints.sql` | Table, RLS policy, two security-invoker functions |

## Account and checkpoint flow

`Game.ts` creates one `OnlineAccount` at startup and keeps a single `accountRestore` promise that login, registration and the Episode One cloud load all await. `configured` is the conjunction of URL and key, so an unconfigured build never reaches the network.

Writes serialise through an internal queue, so a burst of saves cannot reorder. Checkpoint shape is checked twice: the client rejects a wrong `version` for the episode before sending, and `save_player_checkpoint` repeats the check in SQL with `search_path` pinned to the empty string. The function increments a `revision` column that the client does not read, so there is no cloud conflict detection; that is a deliberate gap recorded in tasks rather than a hidden assumption.

Sessions live in `sessionStorage`, which means sign-in does not survive closing the tab. Local slots live in `localStorage` and remain the offline fallback.

## Room protocol

`HospitalSession.connect(code, reconnectOnly)` joins or creates `hospital` by code, stores a reconnection token under `last-wave.ward-reconnection`, and exposes assignable callbacks rather than an event emitter, so `PairedHospitalScene` wires exactly the signals it needs.

State synchronisation is hand-rolled JSON over two messages, `ward` and `phone-state`, not `@colyseus/schema`: `HospitalRun.view(role)` builds a per-client projection that copies arrays and withholds the partner position until both players are gated on the ground floor, and `phone-state` is sent only when its serialisation changes. Client-side shape checks guard every inbound payload.

Inbound message names and their per-second limits: `move` 35, `action` 5, `phone-use` 5, `phone-ice` 1, `phone-signal` 40, `phone-text` 3 with a 400-character cap, `explore` 3 with a 32-character id cap, `phone-share` 2 restricted to `load-chart` and `transfer-strip`, `radio` 1 restricted to four keys. Outbound: `correction`, `reply`, `explored`, `radio`, `ward`, `phone-state`, `phone-ice`, `phone-signal`, `phone-text`.

Movement authority lives in `HospitalRun.move`, which shares `pairClearSegment` and `insidePairFloor` from `src/episodes/episode-02/pairLayout.ts` with the client geometry, so collision is one definition rather than two. Client interaction radii of 2.6 m and 2.4 m sit inside the server's 2.7 m gate, so a legitimate client action is never corrected by rounding.

## Phone path

`HospitalPhone` receives a send callback wired to `HospitalSession.sendPhone`, so signalling is relayed by the room. Authority is server-side: `usePhone` gates presence on evidence, freshness, distance and a clear segment, and `phonePeer` additionally requires the same floor, so a cross-floor pairing attempt returns null and every dependent message aborts. The client adds its own `readPhoneSignal` validation and restricts the offer role, so neither end trusts the other's payloads.

Text mode engages as soon as a partner is present, independent of microphone state. ICE servers come from the room; when the bridge is unconfigured the empty list only changes failure wording, it does not block text.

## Boundaries

Browser code may read `VITE_*` values only. `WARD_API_URL`, `WARD_API_KEY` and `STUN_URLS` are read exclusively in `server/WardApi.mjs`, and `PORT`, `HOST` and `ALLOWED_ORIGIN` only in `server/index.mjs`. The sibling backend is referenced by configuration and documentation, never by an import, so this repository builds and runs without it.

## Verification surfaces

Domain rules: `tests/online-account.test.mjs`, `tests/ward-api.test.mjs`, `tests/hospital-pair.test.mjs`, `tests/hospital-floors.test.mjs`, `tests/hospital-phone.test.mjs`, `tests/hospital.test.mjs`, `tests/save.test.mjs`, `tests/navigation.test.mjs`.

Protocol and browser runs, started manually against isolated servers: `scripts/verify-hospital-multiplayer.mjs` (two live clients), `scripts/verify-hospital-phone.mjs` (native WebRTC with synthetic microphones), `scripts/verify-kiro-ui.mjs` (browser plus a second live client). These are not part of `pnpm test` and their results belong in `docs/TASKS.md` with the command and date.
