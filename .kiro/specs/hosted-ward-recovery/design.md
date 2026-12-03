# Bugfix Design Document

## Overview

Restore the connection and keyboard handoff while preserving room authority and the Episode One checkpoint boundary.

## Root Cause

The HTTP reservation and upgrade used different origin rules. Colyseus and Cloudflare both use `522`. The desktop input source tied keyboard actions to pointer lock, and the visible hospital was kept after a drop without suppressing its station prompt. Only manual save buttons used the Episode One writer.

## Fix Implementation

`HospitalSession` owns the tab's reconnection token. It requires a Colyseus expiry response with the expected message before clearing the token because Colyseus and Cloudflare both use HTTP `522`. An unclassified failure keeps the token and offers the existing reconnect action. An expired run returns through the public lobby on reload. A Cloudflare-generated `522` describes an edge-to-origin timeout. Render logs and deploy events can identify the underlying service failure.

`Game` calls the Episode One checkpoint writer after the beach scene commits and on the live wave's transition to `complete`. The writer deduplicates by scene and boundary, validates via `SaveSystem`, and passes only a successful local envelope to the existing account sync path. Loading a save leaves raw storage intact. The live Colyseus room remains the authority for Episode Two.

Validate origin handling at the HTTP and WebSocket layers. Verify recovery messaging separately from service health and retain the hosted acceptance evidence in `docs/TASKS.md`.

`Game` uses the local connection's validated snapshot to gate live ward controls and the station prompt. The radio stays available during a reconnect. `PairedHospitalScene` dismisses a pending station puzzle on disconnect and restores the authoritative position when the socket has a new ward snapshot. A missing partner leaves local, individually authorized actions available.

## Correctness Properties

**Property 1: Live authority gates station input.** A disconnected socket sends no station request. After a valid ward snapshot, the canvas receives keyboard input and the next station action goes through the existing authority path. _Validates: 2.3, 2.4, 3.1, 3.2, 3.4._

**Property 2: Recovery preserves valid local state.** A transient failure retains the token. Confirmed expiry clears it. A successful story-boundary save writes once before account sync. A failed write retains the prior slot. _Validates: 2.2, 2.5, 3.3._

## Testing Strategy

Run targeted checkpoint and reconnect tests, verify an allowed origin through reservation and upgrade, then drop a real socket in the muted two-client browser walkthrough. Record provider availability, device coverage and any blocked checks in `docs/TASKS.md`.
