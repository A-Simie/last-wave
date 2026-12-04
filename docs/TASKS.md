# Implementation and verification

## Completed game scope

- [x] Supabase account entry from the forest and account-owned episode checkpoints.
- [x] Episode One from Tideline café to the beach, playable evacuation, and recoverable blackout.
- [x] Automatic Episode Two pairing and the five-floor investigation, including both phone exchanges, the ground-floor reunion, and the shared escape.
- [x] In-room reconnect, optional mic voice, text and evidence exchange, and the optional NestJS archive/ICE bridge.
- [x] Kiro specs and steering, source licensing, and a public asset build policy.

[Game design](GAME_DESIGN.md) · [Kiro implementation tasks](../.kiro/README.md) · [Evidence gallery](evidence/README.md)

## Documentation and repository cleanup (2026-12-04)

- Consolidated the current story, contracts, deployment, and verification into the docs index. Removed superseded prototypes, milestone handoffs, a planning prompt with private library references, and generated Kiro execution metadata. Updated the Kiro hook and steering to use the current documentation.
- The default release suite covers shipped behavior. The browser entry checks require Chrome. The ward snapshot experiments exercise the planned floor records and ordered feedback contract. [Follow-up spec](../.kiro/specs/checkpoint-login-hospital-progress-fix/tasks.md)
- With `VITE_ASSET_POLICY=commercial`, `node node_modules/vite/bin/vite.js build --outDir verification.local/docs-cleanup-game-build` passed. `node scripts/verify-model-output.mjs verification.local/docs-cleanup-game-build commercial` confirmed 32 supplied models and four activity assets against their manifests. Both automatic Episode One checkpoint properties passed in the full test run.
- Updated the [sibling backend](https://github.com/A-Simie/last-wave-backend) README, API, architecture, and deployment guide and removed the superseded deployment handoff. Backend TypeScript, ESLint, compilation to an isolated output directory, and **4/4** compiled Node tests passed on the same runtime. This covered Nest HTTP authentication and database-down readiness, snapshot validation, and expiring TURN credentials.
- Checked local links and heading anchors across 41 game Markdown documents and four backend documents. The README’s code sample matches `server/HospitalRun.ts`. Kiro `brief` and `context` load the current scope and specs. `git diff --check` passed in both repositories.
- Next action is to validate the named follow-ups on the target environment. [Next validation](#next-validation)

## Submission review (2026-12-04)

- Updated the README and contributor context to explain how two strangers get to know each other through play. TypeScript (`tsc --noEmit`), ESLint, and the commercial Vite build to `verification.local/social-story-build` passed. The link check covered 41 Markdown documents. The existing gameplay verification and follow-up checks are recorded below.
- Put the live game and the Kiro ward-phone walkthrough at the top of the README. The walkthrough connects the spec, server and browser implementation, tests, and hooks.
- Removed the duplicate forest scare runner and dated evidence outputs. The [gallery](evidence/README.md) links four gameplay captures and the scoped WebRTC result. Dedicated forest, scene, co-op, media, and Supabase runners still provide reproducible checks.
- The phone and radio now direct players to the restricted file after they inspect the toe tags. The release test exercises the phone hint for both roles on all five floors.
- On Node 26.8.2, `node scripts/kiro-workflow.mjs verify` passed typecheck, lint, and **189/189 release tests**. The commercial build passed, and model verification checked 32 supplied models and four activity assets. `node --test tests/follow-up/*.test.mjs` passed one check and reported three failures for the proposed ward snapshot and reply ordering contract.
- `node --test tests/browser/*.test.mjs` reached the isolated Chrome debugging session on retry. Both entry checks timed out in the harness, one on `Runtime.evaluate` and one waiting for the entry fixture. Browser entry interleaving remains an open environment check.

## Episode Two public matchmaking and ward voice (2026-12-03)

- `node scripts/verify-hospital-multiplayer.mjs` exercised the shared room, cancellation, same-role reconnect, five floors, reciprocal phone evidence, and the shared escape.
- `node scripts/verify-kiro-ui.mjs` used an isolated muted browser and a second connected SDK client to walk the floor-5-to-floor-1 route. The recorded run used the entry configuration at that revision.
- `node scripts/verify-hospital-phone.mjs` demonstrated bidirectional native WebRTC with synthetic microphones, both consent orders, text, and track cleanup. A separate two-tab local run exercised live Colyseus signaling with synthetic audio.
- Two hosted clients joined the same ward. A subsequent online play session confirmed communication and clue delivery through the deployed game. Earlier hosted browser sign-in used two real Supabase accounts and read their checkpoints.

## Hosted ward recovery, autosave and keyboard controls (2026-12-03)

- An isolated muted browser exercised keyboard gameplay after button and Escape dismissal. A forced ward socket closure hid station prompts, and reconnect to the same ward restored the wristband interaction through **E**.
- The automatic after-blackout version-5 checkpoint was read from the browser without a manual save. The automatic beach-arrival guard and local-first ordering have focused test coverage.
- A headless controller test measured **1.34 m/s** walking and **7.74 m/s** sprinting with emulated pointer-lock eligibility. Physical keyboard and touch acceptance are separate checks.

## Run verification

```sh
node scripts/kiro-workflow.mjs verify
pnpm build
```

Use the commercial asset policy for a public build. Start isolated local services and follow [Deployment](DEPLOYMENT.md) for dedicated users and sign-in variables before invoking browser or protocol runners. Prefer test accounts and empty checkpoint slots for live Supabase verification.

`pnpm test` runs the release tests used by the Kiro post-task hook. `pnpm test:browser` runs forest account entry in isolated muted Chrome. `pnpm test:ward-progress` exercises the planned snapshot and reply ordering contract.

| Command | What it checks |
| --- | --- |
| `pnpm verify:supabase` | Real sign-in, checkpoint sync, and account isolation |
| `node scripts/verify-hospital-multiplayer.mjs` | Two connected clients, paired progression, and reconnect |
| `node scripts/verify-kiro-ui.mjs` | Muted browser walkthrough with a connected SDK partner |
| `node scripts/verify-hospital-phone.mjs` | WebRTC media and teardown with synthetic microphones |
| `node scripts/verify-forest.mjs` | Forest intro, signed-in entry, and Episode One recovery in isolated Chrome |
| `node scripts/verify-beach-life.mjs` | Beach population, movement, and warning |
| `node scripts/verify-model-output.mjs dist commercial` | Public model outputs against the preparation manifest |

## Next validation

- Re-run `pnpm test:browser` with a working Chrome harness. Implement the planned floor-record and ordered snapshot/reply contract before claiming the ward-progress checks pass.
- Repeat account checkpoint sync and authenticated reconnect against the target hosted build with dedicated accounts.
- Test TURN and physical microphones with two players on different networks. Test physical keyboard and touch on representative devices.
- Validate the optional backend against target PostgreSQL and Docker, including revision conflicts and readiness.
