# Building One Game Two Ways: With and Without Kiro Specs

Last Wave was built across two distinct engineering workflows on the same codebase. **Episode One** was built mainly without `.kiro` specs, steering, or hooks. **Episode Two (the five-floor cooperative Kiroween hospital)** was built with `.kiro/` specs, steering, and automated hooks.

Comparing both workflows on a single real project makes the difference concrete: the `.kiro` spec-driven workflow made architecture, iteration, and verification materially faster, cleaner, and more reliable.

## Timeline in the Repository

| Date | Milestone |
| --- | --- |
| 2026-11-04 | `src/episodes/episode-01` first committed (`9f35df7`) without `.kiro` specs, steering, or hooks |
| 2026-11-28 | Episode Two first draft (`219ac0f`) |
| 2026-11-29 | Cooperative hospital core committed (`a12cd13`, `0d459d4`): `pairLayout.ts`, `server/HospitalRun.ts`, `HospitalPhone.ts`, `HospitalHorror.ts`, and `.kiro/specs/hospital-coop/` |
| 2026-12-01 | `.kiro/` committed (`63e2591`): specs, steering rules, and automated workflow hooks |
| 2026-12-01 – 2026-12-02 | Major hospital workflow revamp: dark Halloween themes, proximity WebRTC/text ward communications, floor 5 → ground floor 1 descent, Supabase Auth/checkpoints, and `halloween-dressing-and-ambience` spec |

## Why the `.kiro` Spec-Driven Build Performed Better

1. **Requirements-first alignment.** `.kiro/specs/hospital-coop/` and `.kiro/specs/online-accounts-and-backend/` defined explicit requirements (`R1`–`R8`) and design contracts before expanding the five-floor ward, Colyseus authority, and Supabase persistence. Each task in `tasks.md` maps directly to requirement IDs and the exact test or verification script that covers it.
2. **Adversarial authority and geometry tests.** Instead of only testing happy paths after bugs appeared, the hospital specs drove adversarial rejection tests in `tests/hospital-pair.test.mjs`, `tests/hospital-floors.test.mjs`, `tests/hospital-phone.test.mjs`, `tests/online-account.test.mjs`, and `tests/hospital-dressing.test.mjs`—rejecting teleports, wall tunnelling, NaN input, solo surge charging, cross-floor phone peering, unauthenticated writes, and pumpkin-geometry collisions.
3. **Steering rules across every session.** `.kiro/steering/` (`product.md`, `structure.md`, `tech.md`) kept every session aligned on PlayCanvas Engine APIs, single-floor streaming, server authority, and asset licensing without re-explaining project constraints.
4. **Automated hooks that catch regressions immediately.** `.kiro/hooks/` runs session-start spec briefing (`SessionStart`), task context loading (`PreTaskExec`), full typecheck/lint/test verification (`PostTaskExec`), per-save ESLint (`PostFileSave`), domain/security test suites on Episode 2, server, networking, and SQL saves (`PostFileSave`), asset licensing checks (`PostFileCreate`), and pre-compaction handoffs (`PreCompact`).
5. **Fast, safe architectural pivots.** During the 2026-12-01 hospital revamp—adding real-time WebRTC ward phone communications with text fallback, dark Halloween dressing (flickering fixtures, pumpkins, skulls, coffins, skeletons, cobwebs, candles), and the 5-to-1 floor descent—the `.kiro` specs and hooks let the project evolve rapidly while keeping Episode One saves, server authority, and commercial asset builds intact.

## Summary

Testing both approaches on the same codebase confirmed that spec-driven development with `.kiro/` scales far better for multi-system, networked 3D games than ad-hoc prompting. Episode One's spec (`.kiro/specs/entry-and-episode-01/`) was later documented to bring the entire project under one unified `.kiro/` specification from forest entry through the Episode Two hospital escape.
