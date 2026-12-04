# Requirements Document

## Introduction

This feature covers the forest sign-in, café opening, city, beach and Episode One handoff.

## Requirements

### Requirement 1: Forest bridge and dungeon login reveal

**User Story:** As a player, I want the forest entrance to lead to the sign-in board, so that I can enter the story.

#### Acceptance Criteria

1. WHEN the application starts, THE SYSTEM SHALL preload the shared character rigs and forest assets and open the entrance automatically.
2. WHEN the bridge sequence plays, THE SYSTEM SHALL show two figures crossing the wooden bridge above the 13.2 m pit, descend to the Halloween dungeon and reveal the perspective-projected HTML sign-in form on the timber board.
3. IF autoplay is blocked, THEN THE SYSTEM SHALL continue the visuals. WHEN reduced motion is enabled or a returning player arrives, THE SYSTEM SHALL show the board directly and offer replay when motion is enabled.

### Requirement 2: Authenticated entry and checkpoint access

**User Story:** As a player, I want to sign in once and resume my own progress, so that I can move between devices.

#### Acceptance Criteria

1. WHEN a player enters a local or hosted build, THE SYSTEM SHALL require a verified Supabase session. IF the provider is missing or unreachable at entry, THEN THE SYSTEM SHALL keep the player at sign-in.
2. WHEN sign-in succeeds, THE SYSTEM SHALL prepare Episode One assets and provide owner-scoped Supabase checkpoints and account-scoped browser backups.

### Requirement 3: Tideline opening and control lessons

**User Story:** As a player, I want to learn the controls in the café, so that I can explore the city.

#### Acceptance Criteria

1. WHEN a player selects Play story, THE SYSTEM SHALL play the captioned 15.4-second Elizabeth Lee / VOA bulletin, followed by reader-paced friend dialogue and bag and phone pickup.
2. WHEN a player successfully practices movement, look and interaction, THE SYSTEM SHALL unlock Head outside. WHILE in the courtyard, THE SYSTEM SHALL provide optional Guide dialogue and the Signal Check clue and quest.
3. WHEN the movement lesson, courtyard Guide, Controls panel, or evacuation HUD shows the WASD instruction, THE SYSTEM SHALL tell desktop players in the same prompt to hold Shift to run.

### Requirement 4: Seafront Avenue and beach admission

**User Story:** As a player, I want a clear route from the café to the beach, so that I can discover the neighborhood along the way.

#### Acceptance Criteria

1. WHEN the player reaches Seafront Avenue, THE SYSTEM SHALL present the 320 ? 240 m city, supplied houses and shops, four walkable restaurant interiors, circulating pedestrians and Porsche traffic with drivers.
2. WHEN the player seeks admission, THE SYSTEM SHALL provide pedestrian directions, the officer cinematic, a 10-credit booth pass purchase and a marked queue that validates beach arrival.

### Requirement 5: Beach discovery, evacuation and blackout

**User Story:** As a player, I want to explore the beach and control my escape, so that I can reach the Episode Two handoff.

#### Acceptance Criteria

1. WHILE the 240 ? 48 m beach is calm, THE SYSTEM SHALL stream beachgoers, share the procedural water height with swimmers and rides, and offer friend conversation, citrus waters and shoreline observation in any order.
2. WHEN all three discoveries are complete for three unpaused seconds, THE SYSTEM SHALL play the warning, restore evacuation controls, stage the separation and fall, and present the blackout recovery and Episode Two pairing.

### Requirement 6: Accessibility, controls and checkpoint recovery

**User Story:** As a player, I want the game to pause safely and return control after a modal, so that I can continue without a mouse click.

#### Acceptance Criteria

1. WHEN focus is lost or a blocking dialog is open, THE SYSTEM SHALL preserve the paused presentation and gameplay state. WHILE reduced motion is enabled, THE SYSTEM SHALL keep cameras and lighting steady.
2. WHEN the final blocking modal closes, THE SYSTEM SHALL restore canvas focus and enable keyboard gameplay with the pointer unlocked. WHILE a text field or modal is active, THE SYSTEM SHALL preserve its keyboard control.
3. WHEN a version-5 checkpoint is loaded, THE SYSTEM SHALL validate geometry and preserve progress. WHEN a supported version 1?4 checkpoint is loaded, THE SYSTEM SHALL migrate it in memory.
