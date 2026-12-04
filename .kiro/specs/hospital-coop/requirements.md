# Requirements Document

## Introduction

This feature covers public pairing and the five-floor cooperative hospital.

## Requirements

### Requirement 1: Automatic public matchmaking

**User Story:** As a player, I want to be paired automatically after the blackout, so that I can meet a stranger through play.

#### Acceptance Criteria

1. WHEN a player enters Episode Two, THE SYSTEM SHALL start a public search, show its progress, and offer cancellation and retry.
2. WHEN both players join the same room, THE SYSTEM SHALL open the ward and preserve their preceding Episode One story and compatible legacy checkpoints.

### Requirement 2: Separate exploration

**User Story:** As a player, I want my own wing and clues, so that my partner and I have to cooperate.

#### Acceptance Criteria

1. WHEN a ward begins, THE SYSTEM SHALL place both players on physical floor 5 in separate wings. THE SYSTEM SHALL allow descent through floors 4, 3 and 2 to ground floor 1.
2. WHILE a floor is active, THE SYSTEM SHALL render that floor alone, with twelve rooms per wing, searchable evidence, departmental dressing and intentionally sealed medical rooms.

### Requirement 3: Reciprocal progression

**User Story:** As a player, I want the clues my partner finds to matter, so that we solve the investigation together.

#### Acceptance Criteria

1. WHEN the players investigate a floor, THE SYSTEM SHALL require local evidence followed by a reciprocal exchange at physical phones and authorization before descent.
2. IF movement or an interaction skips a floor, runs remotely, or violates authority rules, THEN THE SYSTEM SHALL reject it. WHEN a player reconnects, THE SYSTEM SHALL retain completed-floor and optional evidence.

### Requirement 4: Voice and text communication

**User Story:** As a player, I want a usable way to talk or share clues through the ward phone, so that microphone access is optional.

#### Acceptance Criteria

1. WHEN the player picks up a phone, THE SYSTEM SHALL play the crackle and distinguish waiting for the other phone, waiting for voice consent, connecting and connected.
2. IF microphone permission or negotiation fails, THEN THE SYSTEM SHALL keep text available. WHEN the phone closes or focus is lost, THE SYSTEM SHALL end media and signaling.
3. WHERE a hosted relay is configured, THE SYSTEM SHALL use server-issued TURN credentials and keep long-lived relay secrets server-side.

### Requirement 5: Reunion and shared escape

**User Story:** As a player, I want to meet my partner and escape together, so that cooperation has a visible payoff.

#### Acceptance Criteria

1. WHEN both players reach the ground-floor reunion, THE SYSTEM SHALL reveal their partner and open access to separate surge contacts.
2. WHEN both players hold their contacts simultaneously for the required duration, THE SYSTEM SHALL release the exit. IF they are interrupted by a disconnect, pause or release, THEN THE SYSTEM SHALL cancel the incomplete hold.

### Requirement 6: Horror and accessibility

**User Story:** As a player, I want a readable horror atmosphere, so that I can follow clues in dark rooms.

#### Acceptance Criteria

1. WHILE exploring the ward, THE SYSTEM SHALL provide navigable dark lighting, varied flicker and Halloween medical dressing. THE SYSTEM SHALL keep the intro and dialogue readable.
2. WHILE reduced motion is enabled, THE SYSTEM SHALL suppress flicker and preserve shared mute and focus/pause safeguards.

### Requirement 7: Movement and performance

**User Story:** As a player, I want consistent controls and navigation, so that the environment does not obscure objectives.

#### Acceptance Criteria

1. WHEN a player holds Shift during Episode Two movement, THE SYSTEM SHALL increase movement speed and play the running animation within the authority budget.
2. WHEN loading from café to beach, THE SYSTEM SHALL avoid synchronous mass rig construction. WHILE on the beach, THE SYSTEM SHALL preserve moving-character animation, logical crowd activity and smooth shared water heights.
3. WHEN presenting route guidance, THE SYSTEM SHALL route around blocked solids.

### Requirement 8: Deployability and traceable evidence

**User Story:** As a maintainer, I want the hosted build and checks to be reproducible, so that deployment claims match evidence.

#### Acceptance Criteria

1. THE SYSTEM SHALL provide deployable game and separate NestJS/PostgreSQL configuration with optional coturn. Production entry SHALL require Supabase Auth and support account-owned Episode One and Two saves with local fallback.
2. WHEN reporting acceptance, THE SYSTEM SHALL distinguish implemented behavior, automated checks, browser runs and pending WAN, device or database checks in the Kiro spec and task tracker.
