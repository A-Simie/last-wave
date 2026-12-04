# Last Wave development rules

Last Wave is a browser-based third-person social mystery built with PlayCanvas Engine, TypeScript, Vite, and pnpm. Two strangers get to know each other through cooperative gameplay.

## Current scope

Episode One covers forest sign-in, the Tideline café, Seafront Avenue, the beach, wave evacuation, and the blackout. Episode Two opens automatic matchmaking, starts on physical Floor 5, and descends through five playable floors to the ground-floor reunion and shared surge exit. The hospital ends the current story.

Supabase Auth and account checkpoints serve the browser. Colyseus owns the live ward. The separate NestJS backend provides a PostgreSQL room archive and optional TURN credentials. See [architecture](docs/ARCHITECTURE.md) for ownership and [game design](docs/GAME_DESIGN.md) for the player route.

## Engineering

1. Inspect current files and dependencies before changing them.
2. Use documented PlayCanvas APIs and preserve the third-person starter. Keep rendering, state, and UI separate.
3. Keep systems modular and strongly typed. Reuse interactions, authored quest data, and existing utilities.
4. Keep shared hospital geometry, server collision, and stations aligned. Stream one active floor. Retain server-owned movement and puzzle authority.
5. Preserve the accessible forest form, reduced-motion and audio preferences, pause/focus behavior, and versioned save compatibility.
6. Use licensed assets and record source, preparation, and attribution. Keep prepared runtime assets versioned. Use the commercial asset policy for public distribution.
7. Keep server secrets out of client configuration. Avoid unnecessary dependencies and consider desktop and mobile performance.

## Verification and documentation

- Use [Kiro specs, steering, and hooks](.kiro/README.md) to guide feature and bugfix work.
- Run available lint, typecheck, and build scripts. Test gameplay in an isolated muted browser where possible and close task-owned browser and server processes afterward. Record behavior that could not be verified.
- After each task, update [docs/TASKS.md](docs/TASKS.md) with completed work, exact checks and results, limits, and next actions. Keep [contributor context](docs/AGENT_CONTEXT.md) current. Update [architecture](docs/ARCHITECTURE.md) when ownership or contracts change.
- Review the diff before committing.
