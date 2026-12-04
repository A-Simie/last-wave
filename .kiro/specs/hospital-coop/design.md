# Design Document

## Overview

This feature covers public pairing and the five-floor cooperative hospital.

Episode One remains in the existing Engine. Entering the blackout lobby starts a cancellable public search in `HospitalNetworkPanel`. `HospitalSession` waits for an authoritative two-player snapshot before `Game` constructs `PairedHospitalScene`. A persistent player/controller/session owns one disposable floor-world. Stair authorization replaces that world under a short black transition and relocates the player to the correct wing.

`hospitalFloors.ts` defines five department themes and role-specific codes. `pairLayout.ts` owns room geometry, capsule clearance and station anchors shared by rendering and authority. `hospitalFloorEvidence.ts` gives each floor unique journal IDs. `HospitalRun` owns patient floor, stage flags and optional exploration history. Completed floors imply guaranteed evidence; snapshots retain optional discoveries explicitly.

`HospitalSession` batches frame-sampled movement trails rather than approximating turns with a single long chord. Authority checks every segment and total speed. Corrections and floor changes clear stale queued samples. Internal stage indices remain zero-based and advance monotonically for save/reconnect compatibility; the UI maps them to physical floors 5 through 1. Phones require both patients on the same floor and within range; evidence is opposite-role information. Ground-floor gates and surge machines remain locked until both reciprocal investigations complete.

Voice uses scoped WebRTC signaling through Colyseus and optional short-lived TURN credentials from Nest. Text survives microphone denial. Focus, pause, hangup, and disconnect tear down media. Colyseus holds live room state and the reconnect reservation. The Nest/PostgreSQL bridge can archive room snapshots for private operations. `OnlineAccount.ts` uses Supabase Auth and owner-scoped RLS/RPC for Episode One v5 and Episode Two v1 account checkpoints. Versioned browser-local backups remain available to verified accounts. Browser Supabase settings use the URL and the publishable or anon key.

Hospital fixtures use bounded independent lighting failures and steady reduced-motion output. Procedural props supplement licensed medical assets. Floor destruction releases physics, materials and canvases before the next floor is enabled.

Beach performance work bounds visible rig construction and animation while retaining logical people, caps water mesh uploads while retaining continuous analytic height sampling, and replaces repeated breadth-first route scans with cached-edge A* routing. Native input, production browser captures and CPU measurements are separate acceptance evidence.

[Verification](../../../docs/TASKS.md) records dated evidence. [Architecture](../../../docs/ARCHITECTURE.md) maps runtime ownership. This spec’s [tasks](tasks.md) track implementation and environment checks.

## Testing Strategy

Use authoritative floor, movement and phone tests plus real two-client and isolated browser runs. Record hosted relay and physical-device checks separately.
