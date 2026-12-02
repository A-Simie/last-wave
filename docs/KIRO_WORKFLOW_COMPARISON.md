# Building one game two ways: with and without Kiro specs

Last Wave was not built uniformly. Episode One was built without Kiro specs, steering or hooks. The Episode Two hospital was built with them. That was deliberate: the owner wanted to compare the two workflows on the same codebase instead of taking the spec-driven claim on faith.

This document separates three things a reader should not have to untangle: what the repository can prove, what the owner reports from doing the work, and what this comparison cannot establish.

## What the repository shows

| Date | Evidence |
| --- | --- |
| 2026-11-04 | `src/episodes/episode-01` first committed (`9f35df7`) |
| 2026-11-05 onward | Kiro IDE sessions recorded on 8 separate days through 2026-12-02 |
| 2026-11-28 | Episode Two first draft (`219ac0f`) |
| 2026-11-29 | Hospital core committed: `pairLayout.ts`, `server/HospitalRun.ts`, `HospitalPhone.ts`, `HospitalHorror.ts` (`a12cd13`, `0d459d4`) |
| 2026-11-29 | `.kiro/specs/hospital-coop/tasks.md` records importing implementation status that day |
| 2026-12-01 | `.kiro/` committed: specs, steering, hooks (`63e2591`) |

So the agent was in use across the whole project. The variable that changed partway through is not the tool, it is the **method**: written requirements, steering files that constrain every session, a checked task list, and hooks that run verification.

Episode One's spec was written after its code and documents what exists. The hospital spec was written alongside the hospital and drove the rest of it, which is why its tasks carry requirement IDs and name the test or script that covers each one.

## What differs in the artifacts

- **Traceability.** `.kiro/specs/hospital-coop/tasks.md` and `.kiro/specs/online-accounts-and-backend/tasks.md` tie each task to requirement IDs and to the test or verification script that exercises it. Episode One's checked items mostly cite a handoff document instead.
- **Adversarial tests.** The hospital's authority tests assert what must be *rejected*: teleports, wall tunnelling, NaN input, re-use of the position tolerance, a single operator charging the dual surge, cross-floor phone peering. Those assertions came from written requirements about never trusting the client, not from reproducing a bug.
- **Stated limits.** Spec-era tasks carry explicit open items (hosted Supabase, WAN relay, physical devices) rather than silence. Three documents had drifted into contradicting each other about the backend's status; that was found and fixed on 2026-12-02 by reading the specs against the code.
- **Automation that runs.** Six hooks now cover session start, spec task start and finish, file save, new asset creation, and compaction. One of them caught its own problem: the spec-task hooks had been written with Kiro 0.x trigger names, so only one of three ever registered until the names were corrected.

## What this comparison does not establish

Honest limits, because a reader will reach for them anyway:

- **Not a controlled experiment.** Episode One is single-player content and Episode Two is networked multiplayer. The second workflow also benefited from a more mature codebase and from lessons learned in the first.
- **Test density is higher in Episode One, not lower.** Episode One plus the entry sequence is roughly 10,500 lines with about 126 test cases; the hospital plus server plus networking is roughly 3,850 lines with about 32. The hospital's tests concentrate on authority and rejection rather than breadth.
- **No productivity measurement.** Nothing here measures hours, rework or defect rates for either half. The claim that the spec-driven half went better is the owner's experience of doing both, not a metric this repository can produce.
- **The specs did not precede the hospital's first commit.** The draft landed on 2026-11-28 and the spec work began on 2026-11-29, so the accurate statement is that specs drove the hospital from near its start and through all of its expansion, not from its first line.

## The owner's account

Having built one episode each way, the owner reports that the spec-driven half was materially easier to work on: requirements written down before implementation reduced backtracking, steering kept each session inside the project's own rules on collision, authority and licensing, and the hooks turned verification into something that happened by default rather than something to remember. The value showed up most when work resumed after a gap, because the checked task list and the stated limits replaced trying to recall where things stood.

That is a first-hand report, and it is labelled as one. The verifiable part is above it.
