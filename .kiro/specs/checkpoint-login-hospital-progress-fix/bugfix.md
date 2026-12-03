# Bugfix Requirements Document

## Introduction

This requirements-only phase of `.kiro build` defines the correction for missing automatic gameplay checkpoints, the post-authentication entry state, and lost or stale Episode Two hospital progress. It does not authorize code changes.

A **designated gameplay checkpoint** is a successfully committed, stable recovery boundary identified by the game's progression rules. It includes, at minimum, the validated beach entrance and the completed beach escape/blackout. A **durable hospital step** is accepted story progress: the wristband, toe-tag triangle evidence, restricted file, partner load chart, fuse balance, Camera 04 record, partner transfer strip, floor authorization and descent, optional room evidence, reunion, completed dual-circuit unlock, and escape. Movement samples, current phone or microphone presence, temporary lock cooldowns, and an incomplete circuit hold are transient rather than durable.

The bug condition `C(X)` is true when a designated checkpoint commits without an automatic recoverable save, authenticated entry is in flight while an Enter action remains visible or actionable, or a server-accepted durable hospital step is missing from a later authoritative read. Fix checking applies to every `C(X)`. Preservation checking applies to all other inputs and must retain the save, account, multiplayer, collision, story, and streaming contracts below.

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN the validated beach admission transition commits and the player reaches the beach entrance without opening the save menu THEN the system does not automatically replace the prior checkpoint with a valid post-arrival beach checkpoint.

1.2 WHEN the player completes the beach escape/blackout or another designated progression checkpoint without selecting an explicit save action THEN the system requires a separate manual save and can leave recovery at an earlier checkpoint.

1.3 WHEN sign-in establishes a valid account session and game entry or asset loading begins THEN the system keeps the post-authentication Enter control visible while the entry attempt is in flight, provides no dedicated loading state in its place, and leaves a duplicate entry-action path visible.

1.4 WHEN either hospital role has successfully checked the wristband, then inspects the toe-tag triangle clues in the other room, and later requests phone, radio, or contextual guidance THEN the system can treat the wristband as incomplete and instruct the player to check it again.

1.5 WHEN any durable hospital step has been accepted and a later room update, interaction, or permitted reconnect reads progression THEN the system does not reliably retain and expose every accepted step, so prerequisite checks and guidance can regress to an already completed step.

### Expected Behavior (Correct)

2.1 WHEN any designated gameplay checkpoint commits THEN the system SHALL automatically capture exactly one valid post-commit checkpoint through the persistence owner for that mode, without requiring the player to open the save menu; loading that checkpoint SHALL resume at the same stable recovery boundary. For the beach entrance, the saved state SHALL identify the beach-arrival area, completed beach-admission route, and safe beach arrival position rather than the preceding street state.

2.2 WHEN the beach escape/blackout or any comparable designated progression checkpoint completes THEN the system SHALL save it automatically by default before offering continuation that depends on that recovery boundary. Save status MAY be reported to the player, but a separate Save button SHALL NOT be the only way to retain the completed checkpoint.

2.3 WHEN successful authentication starts entry, or an already authenticated player activates entry, THEN the system SHALL synchronously replace the authentication/session controls and Enter action with a visible, accessible loading status before asynchronous entry work proceeds. Mouse, touch, keyboard submit, repeated authentication callbacks, and repeated activation SHALL start at most one entry attempt, one asset-preparation operation, and one scene-entry operation while loading remains active. The loading state SHALL remain until entry succeeds or fails; on failure, the system SHALL restore exactly one retry action, retain the valid session, and leave the existing checkpoint unchanged.

2.4 WHEN the authoritative hospital state has accepted the wristband for either role THEN every later state update, phone prerequisite, radio hint, and contextual prompt in that run SHALL recognize the wristband as complete. After the player inspects the toe-tag triangle clues, guidance SHALL identify the actual next unmet prerequisite, such as opening the restricted file, and SHALL NOT direct the player back to the wristband unless the player intentionally starts a new run or loads an older eligible checkpoint.

2.5 WHEN Colyseus accepts any durable hospital step THEN the system SHALL record that step in authoritative room state before acknowledging success, publish a current view to the affected client or clients, and make every later prerequisite check and guidance decision from that current authoritative state. Repeating the same accepted discovery or interaction SHALL be idempotent and SHALL NOT remove or reorder prior durable progress.

2.6 WHEN either role completes any valid prefix of durable hospital steps on any of the five floors and then receives another room update or reconnects within the reserved reconnect period THEN the system SHALL retain the exact accepted prefix, collected evidence, completed-floor history, current floor, and globally completed wristband state. A floor transition SHALL reset only work intentionally scoped to the new floor; it SHALL preserve prior-floor evidence and SHALL direct the player to the next unmet step on the current floor.

### Unchanged Behavior (Regression Prevention)

3.1 WHEN a transition fails before its checkpoint commits, a storage write is rejected, or a candidate snapshot is invalid THEN the system SHALL CONTINUE TO keep the previous checkpoint bytes intact, avoid exposing a partial checkpoint as loadable, and provide recoverable failure feedback.

3.2 WHEN the game reads existing Episode One saves or raw browser-local slots THEN the system SHALL CONTINUE TO preserve the Episode One version-5 contract, migrate supported versions 1 through 4 safely in memory, keep Episode One and Episode Two slots separate, and avoid rewriting, deleting, or normalizing raw slot contents merely by reading them.

3.3 WHEN an eligible checkpoint is saved outside a connected live ward THEN the system SHALL CONTINUE TO write the browser-local slot first and, for a signed-in account, attempt the owner-scoped episode checkpoint through `OnlineAccount` and optional Supabase afterward. A cloud failure SHALL CONTINUE TO leave the local save usable, and browser code SHALL CONTINUE TO contain only the publishable/anon key rather than a service-role secret.

3.4 WHEN a player is connected to a live cooperative hospital room THEN the system SHALL CONTINUE TO treat Colyseus as the sole authority for movement, floor progression, reciprocal phone exchanges, and the dual circuit. Browser-local and account save, load, and delete operations SHALL CONTINUE TO refuse without changing their slots; room reconnect and snapshot publication SHALL NOT be represented as automatic process-restart restoration.

3.5 WHEN movement, station proximity, line-of-sight, prerequisite, floor-order, or collision validation rejects a hospital request THEN the system SHALL CONTINUE TO reject the request without granting progress and without weakening authoritative movement or collision checks to hide a navigation or persistence failure.

3.6 WHEN players progress through Episode Two THEN the system SHALL CONTINUE TO start on physical floor 5, descend through floors 4, 3, and 2 to ground floor 1, keep the players in separate wings until the ground-floor reunion, require reciprocal physical-phone exchanges, require both surge contacts, and stream only the current floor rather than constructing all hospital rooms simultaneously.

3.7 WHEN a live hospital connection drops or transient interaction state ends THEN the system SHALL CONTINUE TO clear phone/voice presence, active movement state, temporary cooldown-sensitive activity, and any incomplete dual-circuit hold as applicable, while preserving accepted durable progress for the established reconnect window.

3.8 WHEN authentication fails or no authenticated production session exists THEN the system SHALL CONTINUE TO avoid entering public gameplay, restore a usable sign-in or registration action with player-facing recovery text, and expose no unauthenticated production guest path. The existing development-only local preview exception SHALL remain isolated from account and cloud synchronization.

3.9 WHEN manual checkpoint controls are available outside a live ward THEN the system SHALL CONTINUE TO allow explicit save, load, and delete actions; automatic checkpointing SHALL supplement those controls rather than delete unrelated saves or remove intentional manual recovery choices.
