# Cooperative hospital design

Episode One remains in the existing Engine. Blackout hands off to pairing, then `PairedHospitalScene`; the obsolete solo hospital renderer is removed. A persistent player/controller/session owns one disposable floor-world. Stair authorization replaces that world under a short black transition and relocates the player to the correct wing.

`hospitalFloors.ts` defines five department themes and role-specific codes. `pairLayout.ts` owns room geometry, capsule clearance and station anchors shared by rendering and authority. `hospitalFloorEvidence.ts` gives each floor unique journal IDs. `HospitalRun` owns patient floor, stage flags and optional exploration history. Completed floors imply guaranteed evidence; snapshots retain optional discoveries explicitly.

`HospitalSession` batches frame-sampled movement trails rather than approximating turns with a single long chord. Authority checks every segment and total speed. Corrections and floor changes clear stale queued samples. Phones require both patients on the same floor and within range; evidence is opposite-role information. Final-floor gates and surge machines remain locked until both reciprocal investigations complete.

Voice uses scoped WebRTC signaling through Colyseus and optional short-lived TURN credentials from Nest. Text survives microphone denial. Focus, pause, hangup and disconnect tear down media. Nest persists revisioned snapshots in PostgreSQL, but room restart restoration remains outside accepted behavior until implemented and tested.

Hospital fixtures use bounded independent lighting failures and steady reduced-motion output. Procedural props supplement licensed medical assets. Floor destruction releases physics, materials and canvases before the next floor is enabled.

Beach performance work bounds visible rig construction and animation while retaining logical people, caps water mesh uploads while retaining continuous analytic height sampling, and replaces repeated breadth-first route scans with cached-edge A* routing. Native input, production browser captures and CPU measurements are separate acceptance evidence.

Existing historical evidence is in `docs/TASKS.md`, architecture in `docs/ARCHITECTURE.md`, and current takeover state in `docs/ACTIVE_TAKEOVER_HANDOFF.md`. The active delivery checklist is the adjacent `tasks.md`.
