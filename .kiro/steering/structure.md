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

Track work in the matching `.kiro/specs/*/tasks.md`. Before marking verification complete, record the exact command, result, and material limits there or link its evidence in `docs/TASKS.md`. Keep `docs/AGENT_CONTEXT.md` current and update `docs/ARCHITECTURE.md` when contracts or ownership change.

Before compaction or IDE takeover, record the current objective and next action in `docs/AGENT_CONTEXT.md` if work is unfinished. Use the current spec and verification log for evidence. Never fabricate Kiro execution history or verification results. No automatic commit, push or public deployment.
