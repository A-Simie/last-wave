# Last Wave Kiro Workflow

Active specs covering the full experience:
- [Live account required](specs/live-account-required/tasks.md) covers verified entry, account checkpoint ownership and authenticated ward joins and reconnects.
- [Hosted ward recovery](specs/hosted-ward-recovery/tasks.md) covers the Render connection, live room recovery and the Episode One autosave handoff.
- [entry-and-episode-01](specs/entry-and-episode-01/tasks.md) — Forest dungeon bridge login reveal and Episode One (Tideline café → Seafront Avenue → living beach → wave evacuation → blackout).
- [hospital-coop/tasks.md](specs/hospital-coop/tasks.md) — Episode Two (five-floor cooperative hospital, floor 5 to ground-floor 1 descent, Colyseus authority, WebRTC ward phones, dark Halloween themes, and dual-circuit escape).
- [online-accounts-and-backend/tasks.md](specs/online-accounts-and-backend/tasks.md) — Supabase Auth sign-in, owner-scoped cloud checkpoints, the authoritative two-seat room, proximity phone voice/text, and the optional backend bridge.
- [halloween-dressing-and-ambience/tasks.md](specs/halloween-dressing-and-ambience/tasks.md) — Halloween ward pumpkin/prop dressing, supplied street buildings, walkers, and traffic.
- [Checkpoint, entry and hospital progress](specs/checkpoint-login-hospital-progress-fix/tasks.md) covers the remaining entry and authoritative progress work.

## Working with specs

Open a spec from the Kiro Specs panel. Requirements-first feature specs use `requirements.md` with user stories and numbered EARS acceptance criteria, followed by `design.md` and `tasks.md`. Bugfix specs begin with `bugfix.md` and document current, expected and preserved behavior before design and tasks. `.config.kiro` identifies the workflow type. Each task links to its requirements and records the evidence that supports its status. See [Kiro Feature Specs](https://kiro.dev/docs/specs/feature-specs/requirements-first/) and [Kiro Bugfix Specs](https://kiro.dev/docs/specs/bugfix-specs/).

Run a task from the IDE checklist or use the repository verification commands below. Record local checks, browser runs and live playtests with their actual scope in [TASKS.md](../docs/TASKS.md). See [the workflow comparison](../docs/KIRO_WORKFLOW_COMPARISON.md) for the project's historical workflow.

Steering in `steering/` (`product.md`, `structure.md`, `tech.md`) enforces PlayCanvas conventions, single-floor streaming, server authority, asset licensing, and verification discipline. Hooks in `hooks/` use Kiro's `v1` JSON format:

| File | Trigger | Matcher / Scope | Action |
| --- | --- | --- | --- |
| `session-context.json` | `SessionStart` | All sessions | `kiro-workflow.mjs brief` prints the current scope and spec tasks |
| `project-workflow.json` | `PreTaskExec` | Spec task start | `kiro-workflow.mjs context` loads the task lists and contributor handoff |
| `project-workflow.json` | `PostTaskExec` | Spec task finish | `kiro-workflow.mjs verify` runs typecheck, ESLint, and the Node test suite |
| `project-workflow.json` | `PreCompact` | Context compaction | Prompts an update to `docs/ACTIVE_TAKEOVER_HANDOFF.md` and `tasks.md` |
| `code-quality.json` | `PostFileSave` | `\.(ts\|mjs)$` | Runs ESLint on the saved `.ts` or `.mjs` file |
| `domain-and-security.json` | `PostFileSave` | `src/episodes/episode-02/.*\.ts$` | Runs hospital layout, lighting, floor, and Halloween dressing tests |
| `domain-and-security.json` | `PostFileSave` | Server, networking, or SQL files | Runs authority, WebRTC phone, Supabase account, and WardApi tests |
| `domain-and-security.json` | `PostFileSave` | `tsconfig.json`, `vite.config.ts`, `src/core/` | Runs `tsc --noEmit` |
| `asset-license.json` | `PostFileCreate` | `public/assets/.*` | Requires source URL, licence record, and `credits.html` attribution |

See [Kiro hooks](https://kiro.dev/docs/hooks/), [specs](https://kiro.dev/docs/specs/), and [steering](https://kiro.dev/docs/steering/).

Run any workflow command directly with Node 22+:

```sh
node scripts/kiro-workflow.mjs brief
node scripts/kiro-workflow.mjs context
node scripts/kiro-workflow.mjs verify
```

`verify` runs TypeScript (`tsc --noEmit`), ESLint (`eslint .`), and the Node test suite (`node --test tests/*.test.mjs`) sequentially, writing a machine-readable report under `verification.local/kiro-workflow/verification.json`.
