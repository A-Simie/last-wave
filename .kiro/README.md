# Last Wave Kiro workflow

Active specs covering the full experience:
- [entry-and-episode-01](specs/entry-and-episode-01/tasks.md) — Forest dungeon bridge login reveal and Episode One (Tideline café → Seafront Avenue → living beach → wave evacuation → blackout).
- [hospital-coop/tasks.md](specs/hospital-coop/tasks.md) — Episode Two (five-floor cooperative hospital, floor 5 to ground-floor 1 descent, Colyseus authority, WebRTC ward phones and ground-floor dual-circuit escape).
- [online-accounts-and-backend/tasks.md](specs/online-accounts-and-backend/tasks.md) — Supabase Auth sign-in, owner-scoped cloud checkpoints, the authoritative two-seat room, proximity phone voice/text and the optional backend bridge.
- [halloween-dressing-and-ambience/tasks.md](specs/halloween-dressing-and-ambience/tasks.md) — the density pass over existing scenes: ward pumpkins, supplied street buildings, walkers and traffic.

Episode One was built without these specs and the Episode Two hospital was built with them; [the workflow comparison](../docs/KIRO_WORKFLOW_COMPARISON.md) sets out the dates, the artifact differences and the limits of that comparison.

Kiro specs and steering were used throughout core development to shape requirements, guide implementation, and keep the work aligned with the project's architecture and verification rules. Read the requirements and design before changing the game. These checklists track current delivery; `docs/TASKS.md` retains milestone history and detailed acceptance evidence.

Steering in `steering/` preserves the existing engine, story, licensing and verification rules. Hooks in `hooks/` use Kiro's current `v1` JSON format (IDE 1.x / CLI V3):

| File | Trigger | Action |
| --- | --- | --- |
| `session-context.json` | `SessionStart` | `kiro-workflow.mjs brief` prints the current scope and every open spec task |
| `project-workflow.json` | `PreTaskExec` | `kiro-workflow.mjs context` loads the task list and contributor handoff |
| `project-workflow.json` | `PostTaskExec` | `kiro-workflow.mjs verify` runs typecheck, ESLint and the test suite |
| `project-workflow.json` | `PreCompact` | asks the agent to refresh the takeover handoff before compaction |
| `code-quality.json` | `PostFileSave` | lints the single `.ts` or `.mjs` file just saved |
| `asset-license.json` | `PostFileCreate` | requires a source and licence record for any new `public/assets/` file |

See [Kiro hooks](https://kiro.dev/docs/hooks/), [specs](https://kiro.dev/docs/specs/) and [steering](https://kiro.dev/docs/steering/).

Use Node 22.23.4 or newer with dependencies installed through pnpm. The command actions are also executable outside Kiro:

```sh
node scripts/kiro-workflow.mjs brief
node scripts/kiro-workflow.mjs context
node scripts/kiro-workflow.mjs verify
```

Verification runs TypeScript, ESLint and the Node test suite sequentially, stops on failure, and writes an ignored machine-readable report under `verification.local/kiro-workflow/`. Builds and muted browser acceptance remain explicit tasks because they need production assets, isolated servers and a browser. Hooks never deploy, commit, install dependencies, read secrets or send messages.

Kiro IDE 1.5.49 loads this file when a session starts and re-validates it on every save. The three current triggers pass that validation with no warnings, and both command actions run clean on Node 22.23.4. Keep the `*Exec` spellings: the 0.x names `PreTaskExecution` and `PostTaskExecution` are rejected with `[hooks] Hook trigger is not a recognized name`, which leaves the spec-task hooks unregistered. The per-session `hooks.reload.loaded` entry in `~/.kiro/logs/<session>/kiro.log` reports how many of the three registered.
