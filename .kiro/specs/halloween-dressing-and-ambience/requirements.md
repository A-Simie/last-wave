# Requirements Document

## Introduction

This feature covers visual dressing and additional traffic within the existing ward and street layouts.

## Requirements

### Requirement 1: Visual dressing and collision

**User Story:** As a player, I want extra decoration to preserve walkable paths, so that my save still loads in a safe place.

#### Acceptance Criteria

1. WHEN adding dressing, THE SYSTEM SHALL use visual placements without new collision solids. Hospital pumpkins SHALL use data-driven positions tested against shared `pairLayout` geometry.
2. WHEN swapping a procedural facade for a supplied model, THE SYSTEM SHALL reuse the existing street block collision footprint.

### Requirement 2: Ward pumpkins across floors

**User Story:** As a player, I want both wings to look decorated, so that the Halloween theme carries through the ward.

#### Acceptance Criteria

1. WHEN rendering a ward floor, THE SYSTEM SHALL place pumpkins in both wings with clearance from walls, props, gates, barriers, machines and exits.
2. WHERE reduced detail is enabled, THE SYSTEM SHALL use a subset of the same positions.

### Requirement 3: Street buildings, pedestrians and traffic

**User Story:** As a player, I want Seafront Avenue to feel populated, so that the neighborhood stays lively.

#### Acceptance Criteria

1. WHEN dressing the city, THE SYSTEM SHALL distribute the supplied models over existing market and west seafront blocks.
2. WHEN adding walkers and vehicles, THE SYSTEM SHALL reuse existing loops and lanes and space vehicle start positions.

### Requirement 4: Performance and asset policies

**User Story:** As a maintainer, I want the dressing to fit the current runtime and licensing rules, so that both build policies stay usable.

#### Acceptance Criteria

1. WHEN adding population and traffic, THE SYSTEM SHALL reuse streaming, animation range and static batching.
2. WHEN building for the standard or commercial policy, THE SYSTEM SHALL retain the allowed asset set and existing substitutions.

### Requirement 5: Traceable counts

**User Story:** As a maintainer, I want documented counts to match the authored data, so that I can verify scene density.

#### Acceptance Criteria

1. WHEN documenting a prop or population count in `AGENTS.md` or the task tracker, THE SYSTEM SHALL tie it to the data table that produces it.

### Requirement 6: Verification evidence

**User Story:** As a maintainer, I want measurements and checks to state their scope, so that I can evaluate the dressing safely.

#### Acceptance Criteria

1. WHEN accepting the pass, THE SYSTEM SHALL record typecheck, repository ESLint, the placement and regression tests, and both production builds. The task tracker SHALL retain physical-device density as an open check.
