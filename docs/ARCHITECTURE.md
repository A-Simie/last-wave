# Last Wave architecture

The browser renders and controls the game. Colyseus owns the live two-player hospital. Supabase owns player identity and account checkpoints. The separate NestJS backend supports room snapshot archival and optional TURN credentials.

## Ownership map

| Area | Owners |
| --- | --- |
| Bootstrap and scene lifecycle | [main](../src/main.ts), [Game](../src/core/Game.ts), [scenes](../src/scenes) |
| Forest entry | [Forest entrance and login](../src/entry) |
| Café, street, beach, and wave | [Episode One](../src/episodes/episode-01), [FoundationScene](../src/scenes/FoundationScene.ts) |
| Player and input | [Player controller and animation](../src/player), [HUD and dialogs](../src/ui) |
| Hospital layouts, evidence, and floor rendering | [Episode Two](../src/episodes/episode-02), [PairedHospitalScene](../src/scenes/PairedHospitalScene.ts) |
| Server authority and session recovery | [Colyseus entry point](../server/index.mjs), [HospitalRun](../server/HospitalRun.ts), [HospitalSession](../src/networking/HospitalSession.ts) |
| Ward communications | [HospitalPhone](../src/networking/HospitalPhone.ts), [WardApi](../server/WardApi.mjs), [Nest backend](https://github.com/A-Simie/last-wave-backend) |
| Account entry and save ownership | [OnlineAccount](../src/networking/OnlineAccount.ts), [WardAccount](../server/WardAccount.mjs), [Supabase migration](../supabase/migrations/202612010001_player_checkpoints.sql) |

## Browser and Episode One

One PlayCanvas application owns the forest entry and the scenes that follow. The forest loads its entry assets first and projects an accessible HTML form onto its turning sign. Valid account entry stages the main assets and disposes forest-specific resources.

`Game.ts` coordinates the scene manager, authenticated session, modal focus, audio, and saves. Shared systems model interactions, dialogue graphs, quest events, inventory, clues, and save validation. Episode One composes the café and beach areas through `FoundationScene`. The queue-to-beach transition validates a candidate arrival before committing it. A failed load retains the paid admission and offers retry or return.

The evacuation begins after three discovery events and a pause-aware delay. It takes ownership of beach presentation for the warning, returns movement for the evacuation, then reaches a stable after-blackout boundary. Save and scene transitions validate area and position together.

## Live hospital

The public Colyseus matchmaking pool assigns two verified accounts to one room. The client waits for a paired snapshot before building the hospital. Each account has its own role, current floor, and progress. Colyseus validates movement trails, collision, proximity, and prerequisites before updating state. The server and browser share `pairLayout.ts` for floor geometry and station locations.

`HospitalRun` validates both active and reachable receivers on the same floor before it grants the partner evidence. Local fuse and authorization actions require the corresponding accepted receipt. The room reveals the partners on Floor 1 and owns the six-second surge timer.

The room reports the next floor in its snapshot. The browser stages the corresponding world, then retires the previous floor and repositions its interaction stations. Only the active floor renders. Players can descend independently once both authorizations have been delivered, with shared play resuming through the same-floor phone rule.

Matched rooms reserve a dropped player’s seat for up to 120 seconds. Reconnect requires the same Supabase account and a valid Colyseus recovery token. The game waits for a fresh snapshot before restoring interactions. A process restart ends the live room.

## Voice and text

`HospitalPhone` manages handset state, explicit microphone consent, WebRTC negotiation, text, evidence, and media cleanup. The room scopes signaling and evidence to the current pair and floor. Text and evidence use Colyseus. WebRTC carries the optional media stream. The room can request ICE configuration from the Nest backend using an internal key. A configured relay issues short-lived credentials. Configured STUN remains available when the relay bridge is unavailable.

## Persistence boundaries

| Record | Owner | Use |
| --- | --- | --- |
| Episode One checkpoint, version 5 | Account-scoped local storage and Supabase | Safe area and progression snapshot, with in-memory migration of versions 1–4 |
| Episode Two checkpoint, version 1 | Separate account-scoped storage and Supabase | Saved episode boundary. Live progression uses the active room |
| Live ward state | Colyseus in memory | Current roles, position, progress, evidence, and short reconnect window |
| Ward snapshot archive, version 1 | Optional NestJS API and PostgreSQL | Best-effort revisions for private operations and retention |

Episode One writes the automatic save after committing the beach or blackout, then syncs to Supabase. The local copy remains available for the verified account if cloud persistence is unavailable. Supabase row-level security restricts reads to the owner. Save and delete RPCs validate ownership and payload. Browser-wide legacy save bytes are preserved separately.

## Assets and release checks

Prepared runtime assets are in [public/assets](../public/assets/README.md). Raw source packs are kept outside the runtime bundle. The commercial asset policy substitutes and excludes restricted models. The license register and credits carry the attribution trail. [Asset licenses](ASSET_LICENSES.md)

Implementation requirements and verification live in [Kiro](../.kiro/README.md) and [Verification](TASKS.md). [Deployment](DEPLOYMENT.md) documents environment configuration and service health.
