# Implementation Plan

## Overview

Require live Supabase accounts for every game build and authenticated ward requests.

## Tasks

- [ ] 1. Remove the development shortcut and verify restored identities before entry.
    - _Requirements: 2.1, 2.2, 3.1_
- [ ] 2. Scope local checkpoints and ward recovery to the account.
    - _Requirements: 2.4, 3.2_
- [ ] 3. Verify Supabase tokens at ward entry and enforce recovery ownership.
    - _Requirements: 2.3, 3.3_
- [ ] 4. Run the targeted and Kiro verification commands and update deployment instructions.
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 3.1, 3.2, 3.3_
