# Bugfix Requirements Document

## Introduction

A ward accepts a seat before its WebSocket opens. After a successful join, a failed reconnect can leave the ward visible with an **E** prompt even though the client cannot send a station action. Separately, the Episode One handoff previously relied on a manual save.

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN the browser origin differs from the configured Render value THEN the reservation can succeed before the WebSocket is rejected.

1.2 WHEN the relay reports a timeout or an expired ward THEN the game can show the same generic reconnect error or try a new room on entry.

1.3 WHEN a player dismisses an instruction or dialog and pointer lock is released THEN WASD can require a canvas click.

1.4 WHEN the live ward socket drops THEN the scene can keep showing an actionable **E** prompt while inputs cannot reach the room.

1.5 WHEN beach arrival or blackout completes THEN the local checkpoint can still contain the preceding story boundary.

### Expected Behavior (Correct)

2.1 WHEN the room server has an origin allowlist THEN the system SHALL apply it to both reservation and upgrade, and explain a rejected game origin.

2.2 WHEN reconnect fails temporarily THEN the system SHALL retain the recovery token; WHEN Colyseus confirms expiry THEN the system SHALL clear the token and explain how to re-enter the public lobby.

2.3 WHEN the last blocking dialog closes THEN the system SHALL restore gameplay focus and allow WASD and **E** without requiring mouse pointer lock.

2.4 WHEN the ward socket drops THEN the system SHALL suspend station inputs and present reconnect status; WHEN a fresh ward snapshot confirms recovery THEN the system SHALL restore the authoritative position and station input.

2.5 WHEN beach arrival commits or blackout completes THEN the system SHALL save the matching version-5 boundary locally before account sync and before blackout continuation.

### Unchanged Behavior (Regression Prevention)

3.1 WHEN only the other player disconnects THEN the system SHALL CONTINUE TO allow authoritative actions that require only the local player.

3.2 WHEN a text field, puzzle or other blocking dialog is active THEN the system SHALL CONTINUE TO give that surface control of keyboard input.

3.3 WHEN a local write fails THEN the system SHALL CONTINUE TO preserve the prior slot and provide manual recovery. Live hospital progress SHALL CONTINUE TO belong to Colyseus.

3.4 WHEN two eligible clients join the same ward THEN the system SHALL CONTINUE TO enforce role assignment, movement, proximity and cooperative prerequisites on the server.
