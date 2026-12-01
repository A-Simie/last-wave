---
inclusion: always
---

# Ownership and continuity

- `src/episodes/episode-01/`: cafe, street, beach, evacuation and performance.
- `src/episodes/episode-02/`: hospital layout, floor stories, evidence, drawing and horror dressing.
- `src/scenes/PairedHospitalScene.ts`: single cooperative hospital scene and streamed floor lifecycle.
- `src/networking/`: client session and phone/voice lifecycle.
- `server/`: Colyseus room, authoritative HospitalRun, movement and backend bridge.
- `tests/`, `scripts/verify-*.mjs`: domain regressions and real browser/network acceptance.

Track active work in `.kiro/specs/hospital-coop/tasks.md`. Before marking a verification task complete, record the exact command, result and material limits there or link its evidence in `docs/TASKS.md`. Keep `docs/AGENT_CONTEXT.md` current and update `docs/ARCHITECTURE.md` when contracts or ownership change.

Before compaction or IDE takeover, rewrite the current section of `docs/ACTIVE_TAKEOVER_HANDOFF.md`: objective, accepted five-floor scope, changed files, checks actually completed, unresolved failures, active process ports and precise next actions. Historical notes must not override the current checkpoint. Never fabricate Kiro execution history or verification results. No automatic commit, push or public deployment.
