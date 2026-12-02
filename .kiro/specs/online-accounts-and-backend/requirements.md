# Online Accounts, Cooperative Room and Backend Bridge Requirements

Scope: player identity, cloud checkpoints, the authoritative cooperative room, ward phone signalling and the bridge to the separate backend service. Episode content requirements live in `../entry-and-episode-01/` and `../hospital-coop/`.

## R1 - Account identity and session handling

Online entry shall use Supabase Auth REST directly, with no additional client dependency: password grant, signup, logout and refresh against `/auth/v1/*`. The browser shall receive only the project URL and publishable/anon key through `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`; a service-role key shall never appear in client configuration or in a build artifact.

The client shall treat accounts as unconfigured when either value is blank, report that state in developer-facing terms only, and keep player-facing copy limited to sign-in recovery wording. In Vite development builds only, a syntactically valid email and an eight-character password may enter a local preview that creates no account and syncs nothing; production builds shall contain no such bypass.

Sessions shall be stored under `last-wave.account-session.v1`, shall refresh when expiry is within 30 seconds, and shall survive a transient network failure without signing the player out. A 401 on an authenticated request shall clear the stored session once and retry at most one refresh.

## R2 - Owner-scoped cloud checkpoints

Episode One and Episode Two checkpoints shall be stored per account and per episode, with Episode One pinned to format version 5 and Episode Two to format version 1. The database shall enforce ownership rather than trusting the client: row-level security shall grant a signed-in user read access to their own rows only, writes and deletes shall be possible solely through `save_player_checkpoint` and `delete_player_checkpoint`, and both functions shall reject an unauthenticated caller, a wrong episode, a mismatched format version, a non-object snapshot and a snapshot over 60,000 bytes.

Saving shall be local-first: the browser-local slot shall be written before any cloud call, a cloud failure shall leave the local checkpoint intact and say so, and loading shall fall back to the local copy when the cloud row is missing, invalid or unreachable. Deleting shall remove the cloud row before the local copy, so a failed cloud delete leaves both in place. While a live cooperative room is connected, save, load and delete shall all refuse and state that the local checkpoint is unchanged.

## R3 - Authoritative cooperative room

A Colyseus room named `hospital` shall own cooperative state for at most two clients, matched by a ward code of 4 to 12 uppercase alphanumeric characters and filtered so a code reaches only its own room. The room shall simulate at a 100 ms interval and shall remain the single authority for movement, floor progression, evidence prerequisites, the dual surge hold and the escape.

Movement shall be validated, never trusted: each update carries a trail of 1 to 32 points whose final point matches the claimed position, every point shall sit between 0.9 m and 3.5 m of height, cumulative horizontal travel shall stay inside a replenishing speed budget capped at 1.5 m, and every segment shall pass a capsule sweep against floor geometry with 0.35 m clearance plus a footprint sample every 0.1 m. A rejected update shall return the last authoritative position as a correction rather than relaxing the check.

Interactions shall require presence: the actor shall be online, active, seen within 1500 ms and within 2.7 m of the station anchor for that action, 3 m for a gate. Wrong codes shall apply a 3000 ms cooldown, stair descent shall require partner authorisation, the surge shall charge only while both players are armed and present at their machines, and the exit shall open only after the unlock. Partner position shall stay hidden until both players are gated on the ground floor.

A dropped client shall keep its slot for 120 seconds and shall restore role, floor and collected evidence on return; a second drop or a leave shall dispose the room.

## R4 - Ward phone voice and text

Phone exchanges shall ride the room connection as typed messages, with no separate signalling server. Voice shall require proximity: the server shall permit phone presence only for a player holding both the wristband and the file, online, fresh within 1500 ms, within 2.7 m of their phone anchor and with a clear segment to it, and shall permit peering only when the partner satisfies the same test on the same floor. Signalling payloads shall be validated independently on both ends, bounding SDP at 32,768 and ICE candidates at 4,096 characters.

Text and shared evidence shall be the fallback, available whenever both players are at their phones without any microphone. Opening a phone shall never request a microphone implicitly; voice shall start only on an explicit request and shall fail closed to text with a stated reason when the context is insecure, permission is denied, negotiation fails or 30 seconds elapse. Losing focus or hiding the page shall hang up, stop every track and close the audio context.

## R5 - Backend bridge and relay credentials

The room process shall reach the separate backend service through one bridge that is optional by construction: with no URL configured, ICE returns the configured STUN list or an empty list and snapshot publishing is a no-op. When a URL is configured it shall be http or https, carry no embedded credentials, require a key of at least 32 characters, send that key as a bearer token, and time out in 4 seconds. Queued room snapshots shall collapse to the newest revision without reordering, and a failed publish shall log the loss and leave the live room running.

Backend credentials shall exist only in the server process environment. Persisted room snapshots shall not be presented as automatic restart restoration: nothing in this repository reads them back.

## R6 - Transport hardening

The room transport shall bind the configured host and port with a default of 2567, verify an exact allowed origin when one is configured, cap payloads at 65,536 bytes, expose a health route, shut down gracefully on SIGINT and SIGTERM, and rate-limit every inbound message type per client and per second.

## R7 - Evidence discipline

Each requirement above shall be traceable to automated tests for domain rules and to real client or browser runs for protocol behavior, and the two shall be labelled separately. Hosted Supabase operation, WAN relay, physical devices and database recovery shall not be described as accepted without a corresponding run.
