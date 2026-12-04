# Last Wave with Kiro

Last Wave has two playable episodes. Episode One was developed scene by scene. Episode Two’s co-op route uses requirements-first specs to connect player experience, authoritative server behavior, and verification. [Game and demo](../README.md)

## Trace the ward phone feature

1. **Start with the acceptance criterion.** Requirement 3 makes the exchange at physical phones a step in each floor’s progression. Requirement 4 requires a usable text receiver when voice permission or negotiation fails. [Requirements](specs/hospital-coop/requirements.md#requirement-3-reciprocal-progression)
2. **Follow the design into the code.** One room owns the participants, floor and evidence receipts. `HospitalRun` checks phone presence and discovered evidence before granting the other player a clue. `HospitalPhone` owns consent and media cleanup. [Design](specs/hospital-coop/design.md) · [Room](../server/HospitalRun.ts) · [Receiver](../src/networking/HospitalPhone.ts)
3. **Run the verification.** The authority tests prove that a correct answer still needs partner evidence. The phone suite covers both consent orders and teardown. The file-save hook runs targeted domain tests, and the post-task hook runs the full release checks. [Quest tests](../tests/hospital-pair.test.mjs) · [Phone tests](../tests/hospital-phone.test.mjs) · [File-save hook](hooks/domain-and-security.json) · [Post-task hook](hooks/project-workflow.json)

## Feature specs

| Spec | What it covers |
| --- | --- |
| [Entry and Episode One](specs/entry-and-episode-01/tasks.md) | Forest sign-in, café, street, beach, evacuation, and blackout |
| [Hospital co-op](specs/hospital-coop/tasks.md) | Automatic pairing, five-floor investigation, reciprocal phone evidence, and shared escape |
| [Online accounts and backend](specs/online-accounts-and-backend/tasks.md) | Verified accounts, checkpoints, authoritative networking, and the archive/ICE bridge |
| [Halloween dressing and ambience](specs/halloween-dressing-and-ambience/tasks.md) | Navigable horror dressing and the populated street |

Feature specs use `requirements.md`, `design.md`, and `tasks.md`. Requirements state observable behavior. The design assigns ownership. The task list records what was built and how it was checked.

## Bugfix specs

| Spec | What it covers |
| --- | --- |
| [Live account required](specs/live-account-required/tasks.md) | Supabase sign-in across environments, account-scoped saves, and authenticated ward recovery |
| [Hosted ward recovery](specs/hosted-ward-recovery/tasks.md) | Origins, reconnect, interaction recovery, and Episode One autosave |
| [Checkpoint and hospital progress](specs/checkpoint-login-hospital-progress-fix/tasks.md) | Accepted checkpoint and entry work plus follow-up contracts for ward snapshots and reply ordering |

Bugfix specs start with `bugfix.md` and record the defect, expected behavior, and preservation requirements before the design and tasks. The [.config files](specs) identify Kiro’s workflow types. [Kiro spec documentation](https://kiro.dev/docs/specs/)

## Steering and hooks

[Product, structure, and engineering steering](steering) define the completed game’s scope, code ownership, licensing, and verification expectations. [Hooks](hooks) connect the workflow to the repository.

| Event | Action |
| --- | --- |
| `SessionStart` | Print scope and open spec tasks |
| `PreTaskExec` | Load spec tasks and contributor context |
| `PostTaskExec` | Run TypeScript, ESLint, and the release tests |
| `PostFileSave` | Lint edited source and run relevant domain checks |
| `PostFileCreate` | Check source and license attribution for runtime assets |
| `PreCompact` | Record current task evidence and next steps in contributor context |

```sh
node scripts/kiro-workflow.mjs brief
node scripts/kiro-workflow.mjs context
node scripts/kiro-workflow.mjs verify
```

The same verification command works from a terminal. Results and environment-specific limitations live in [Verification](../docs/TASKS.md). [Kiro hooks documentation](https://kiro.dev/docs/hooks/)
