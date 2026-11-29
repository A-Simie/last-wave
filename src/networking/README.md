# Hospital multiplayer

`HospitalSession.ts` owns the browser connection to a two-seat Colyseus hospital room: matchmaking, ward codes, typed snapshots, radio messages and reconnection. The server authorizes evidence, movement, gates and the exit.

With Node 22.23.4 or newer, run `pnpm server` and `pnpm dev` in separate terminals. Two players use the same optional ward code or the public queue. The default server address uses the page hostname on port 2567. Set `VITE_MULTIPLAYER_URL` before building when deploying elsewhere; hosted play needs secure WebSockets.

Express supplies Colyseus HTTP endpoints in the same Node process. NestJS/PostgreSQL are not required for this chapter. Live rooms are in memory, with 120-second reconnection; local Episode 1 and Episode 2 checkpoints stay independent.

See [the hospital handoff](../../docs/KIRO_HOSPITAL_HANDOFF.md) for ownership, verification and limits.
