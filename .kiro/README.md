# Last Wave Kiro workflow

Active specs covering the full experience:
- [entry-and-episode-01](specs/entry-and-episode-01/tasks.md) — Forest dungeon bridge login reveal and Episode One (Tideline café → Seafront Avenue → living beach → wave evacuation → blackout).
- [hospital-coop/tasks.md](specs/hospital-coop/tasks.md) — Episode Two (five-floor cooperative hospital, floor 5 to ground-floor 1 descent, Colyseus authority, WebRTC ward phones and ground-floor dual-circuit escape).

Read the requirements and design before changing the game. These checklists track current delivery; `docs/TASKS.md` retains historical milestones and detailed acceptance evidence.

Steering in `steering/` preserves the existing engine, story, licensing and verification rules. Hooks in `hooks/` use Kiro's current `v1` JSON format (IDE 1.x / CLI V3). They load project context before a spec task, run local checks after a task, and request a portable handoff before compaction. See [Kiro hooks](https://kiro.dev/docs/hooks/), [specs](https://kiro.dev/docs/specs/) and [steering](https://kiro.dev/docs/steering/).

Use Node 22.23.4 or newer with dependencies installed through pnpm. The command actions are also executable outside Kiro:

```sh
node scripts/kiro-workflow.mjs context
node scripts/kiro-workflow.mjs verify
```

Verification runs TypeScript, ESLint and the Node test suite sequentially, stops on failure, and writes an ignored machine-readable report under `verification.local/kiro-workflow/`. Builds and muted browser acceptance remain explicit tasks because they need production assets, isolated servers and a browser. Hooks never deploy, commit, install dependencies, read secrets or send messages.

These files were introduced on 2026-11-29 for ongoing development. Existing implementations and historical results were imported into the checklist; their presence does not claim earlier work ran in Kiro. Hook commands are tested locally; actual event dispatch must be confirmed in the installed Kiro IDE. Older Kiro versions use a different hook schema; upgrade or recreate the same hooks through that version's hook editor rather than enabling duplicate definitions.
