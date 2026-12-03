# Hospital multiplayer

`HospitalSession.ts` owns public matchmaking, typed snapshots, radio messages and reconnection for a two-seat Colyseus hospital room. The server authorizes evidence, movement, gates and the exit.

With Node 22.23.4 or newer, configure the Supabase project as described in `.env.example`, then run `pnpm server` and `pnpm dev` in separate terminals. Sign in before opening Episode Two. The lobby searches automatically and opens once both verified players share a ward. Set `VITE_MULTIPLAYER_URL` before building when deploying elsewhere, and set the matching `SUPABASE_URL` and `SUPABASE_ANON_KEY` on the room host.

The room process serves Colyseus over `node:http` with the WebSocket transport and a `/health` route; it uses no HTTP framework. An optional separate service can supply private room snapshots and short-lived TURN credentials through server/WardApi.mjs, which is a no-op when no URL is configured. Set WARD_API_URL and WARD_API_KEY only on the Colyseus server. Live rooms are in memory, with 120-second reconnection; local Episode 1 and Episode 2 checkpoints stay independent.

See [the hospital handoff](../../docs/KIRO_HOSPITAL_HANDOFF.md) for ownership, verification and limits.

HospitalPhone.ts owns explicit microphone enable, WebRTC voice, text fallback, evidence sharing and cleanup. Physical phone presence on both sides is server-authorized. HTTPS/localhost is required for microphone access; reliable WAN voice needs configured TURN. See docs/ACTIVE_TAKEOVER_HANDOFF.md for current verification and backend setup status.
