# Deployment and local setup

Last Wave uses a Vite client, a Colyseus room server, Supabase Auth and checkpoints, and an optional NestJS archive and ICE service. [Backend deployment](https://github.com/A-Simie/last-wave-backend/blob/main/DEPLOYMENT.md)

## Run both episodes locally

1. Use Node **22.23.4+** and pnpm. Run `pnpm install`.
2. Create or choose a Supabase project for development. Enable email authentication and apply [the player-checkpoint migration](../supabase/migrations/202612010001_player_checkpoints.sql) in that project.
3. Copy [`.env.example`](../.env.example) to `.env`. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to the project URL and its publishable or anon key. The local room server can reuse these two values.
4. Run `pnpm server` and `pnpm dev` in separate terminals. The room server defaults to port 2567. With `VITE_MULTIPLAYER_URL` empty, the client uses the page hostname and port 2567.
5. Sign in with two accounts in separate browser profiles or sessions, complete each blackout, and open Episode Two in both. Registration may require an email confirmation depending on the project’s settings.

## Configure the hosted stack

| Service | Required configuration |
| --- | --- |
| Supabase | Email auth and the player-checkpoint migration |
| Vite client | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_MULTIPLAYER_URL` pointing to the secure Colyseus endpoint |
| Colyseus | `SUPABASE_URL` and `SUPABASE_ANON_KEY` for the same project, and `ALLOWED_ORIGIN` with the frontend origin |
| Optional NestJS backend | `DATABASE_URL` and generated `INTERNAL_API_KEY`, plus STUN or TURN configuration if used |
| Colyseus to NestJS | `WARD_API_URL` and `WARD_API_KEY` matching the Nest service key |

Production uses an HTTPS frontend and WSS matchmaking. `ALLOWED_ORIGIN` is a comma-separated list of exact origins, including scheme and optional port. Example `https://your-game.example`. Keep service-role, relay, database, and internal API credentials server-side. `VITE_*` values are included in the browser build.

For Render, run `pnpm server` with the host-provided port. The game server reports process health at `GET /health`. When using the separate NestJS service, `GET /health/live` reports its process health and `GET /health/ready` checks the database and archive migration. Confirm a real paired room after an origin change. A successful health or reservation response covers a different step from a successful WebSocket upgrade.

## Build and verify

The public distribution uses the commercial asset policy. Set `VITE_ASSET_POLICY=commercial` in the build environment and run `pnpm build`. Vite writes the static output to `dist/`. [Asset licensing](ASSET_LICENSES.md)

Run `node scripts/kiro-workflow.mjs verify` for typecheck, lint, and automated tests. The sign-in and multiplayer runners use dedicated accounts configured with `SUPABASE_TEST_EMAIL_A`, `SUPABASE_TEST_PASSWORD_A`, and corresponding `B` values where two users are required. Use empty checkpoint slots for `pnpm verify:supabase`. [Verification commands and scope](TASKS.md)
