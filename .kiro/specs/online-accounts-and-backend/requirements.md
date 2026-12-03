# Requirements Document

## Introduction

This feature covers account entry, cloud checkpoints, the authoritative ward and the optional server bridge.

## Requirements

### Requirement 1: Account identity and session handling

**User Story:** As a player, I want my account to stay usable through ordinary network interruptions, so that I can safely resume play.

#### Acceptance Criteria

1. WHEN registering, signing in, signing out or refreshing, THE SYSTEM SHALL use Supabase Auth REST. THE SYSTEM SHALL expose only `VITE_SUPABASE_URL` and the publishable or anon key to the browser.
2. IF a browser account setting is blank, THEN THE SYSTEM SHALL show sign-in recovery wording. WHERE a development build is unconfigured, THE SYSTEM SHALL accept a valid email and a password of at least eight characters for local preview.
3. WHEN an account session is created, THE SYSTEM SHALL store it under `last-wave.account-session.v1` and refresh within 30 seconds of expiry. IF a transient request fails, THEN THE SYSTEM SHALL retain the account. IF authentication returns 401, THEN THE SYSTEM SHALL clear the stale session and retry refresh at most once.

### Requirement 2: Owner-scoped cloud checkpoints

**User Story:** As a player, I want my own checkpoints to survive service interruptions, so that I can keep playing.

#### Acceptance Criteria

1. WHEN storing a checkpoint, THE SYSTEM SHALL scope it by account and episode in format 5 for Episode One or format 1 for Episode Two. Reads SHALL use owner-scoped RLS. Writes and deletes SHALL use `save_player_checkpoint` and `delete_player_checkpoint`.
2. IF a checkpoint call has an unauthenticated caller, wrong episode, wrong format, non-object snapshot or snapshot above 60,000 bytes, THEN THE SYSTEM SHALL reject it where applicable.
3. WHEN saving, THE SYSTEM SHALL write locally before syncing. IF the cloud row is missing, invalid or unreachable, THEN THE SYSTEM SHALL use the local copy. WHEN deleting, THE SYSTEM SHALL delete the cloud row before the local copy.
4. WHILE a live cooperative room is connected, THE SYSTEM SHALL refuse user save, load and delete operations and explain that the room owns progress.

### Requirement 3: Authoritative cooperative room

**User Story:** As a survivor, I want consistent room authority and recovery, so that both players see the same progress.

#### Acceptance Criteria

1. WHEN two public clients are present, THE SYSTEM SHALL run a two-seat Colyseus hospital at a 100 ms tick and authorize movement, clues, floor progression, the dual surge and escape.
2. WHEN receiving movement, THE SYSTEM SHALL require 1?32 trail points, a matching endpoint, height 0.9?3.5 m, a replenishing budget capped at 1.5 m, a 0.35 m capsule sweep and footprint samples every 0.1 m. IF movement fails validation, THEN THE SYSTEM SHALL send the authoritative position.
3. WHEN a player interacts, THE SYSTEM SHALL require activity within 1500 ms and proximity of 2.7 m or 3 m for a gate. Wrong codes SHALL apply a 3000 ms cooldown. The floor and ground-floor visibility rules SHALL gate descent and partner reveal.
4. WHEN an unmatched client drops, THE SYSTEM SHALL release its seat. WHEN a matched client drops, THE SYSTEM SHALL reserve its original role and evidence for 120 seconds. IF a matched reservation expires or a matched player leaves by choice, THEN THE SYSTEM SHALL end the run.

### Requirement 4: Ward voice and text

**User Story:** As a player, I want both phone receivers to honor proximity and consent, so that clue sharing works when voice is unavailable.

#### Acceptance Criteria

1. WHEN both players with their wristband and file are online, fresh within 1500 ms and using a phone within 2.7 m on the same floor with a clear segment, THE SYSTEM SHALL allow scoped phone messages. SDP and ICE candidate payloads SHALL stay within 32,768 and 4,096 characters respectively.
2. WHEN a player grants microphone permission, THE SYSTEM SHALL request ICE and start negotiation after both players are ready. IF microphone access or ICE fails, or negotiation fails or exceeds 30 seconds, THEN THE SYSTEM SHALL keep text and evidence usable.
3. WHEN the user hangs up, hides the page or loses focus, THE SYSTEM SHALL stop every track and close the audio context.

### Requirement 5: Backend bridge and relay credentials

**User Story:** As an operator, I want optional relay and snapshot services, so that a bridge fault leaves the ward usable.

#### Acceptance Criteria

1. WHERE the bridge is configured, THE SYSTEM SHALL request credentials and publish snapshots over HTTP(S) with a bearer key of at least 32 characters and a four-second deadline. The bridge URL SHALL omit embedded credentials.
2. IF relay credentials are unavailable, THEN THE SYSTEM SHALL use configured STUN or host candidates. WHEN publishing snapshots, THE SYSTEM SHALL collapse queued revisions to the newest value without reordering and keep the live room running if publication fails.
3. THE SYSTEM SHALL store bridge secrets server-side. Persisted snapshots SHALL remain archival; room restart recovery requires another capability.

### Requirement 6: Transport and origin checks

**User Story:** As a maintainer, I want seat requests and WebSocket upgrades to agree, so that users can recognize a rejected game address.

#### Acceptance Criteria

1. WHEN starting the room server, THE SYSTEM SHALL bind the configured host and port or port 2567, expose `/health`, limit payloads to 65,536 bytes, rate-limit incoming messages and handle SIGINT and SIGTERM.
2. WHERE the origin allowlist is configured, THE SYSTEM SHALL apply it to reservation and upgrade. IF a browser origin is rejected, THEN THE SYSTEM SHALL show address recovery wording.

### Requirement 7: Verification evidence

**User Story:** As a maintainer, I want check results with traceable scope, so that I can verify hosted behavior before release.

#### Acceptance Criteria

1. WHEN recording acceptance, THE SYSTEM SHALL distinguish automated domain coverage, real client or browser protocol tests and pending hosted Supabase, WAN, device and database checks.
