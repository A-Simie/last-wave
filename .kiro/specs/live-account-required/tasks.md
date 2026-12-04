# Implementation Plan

## Overview

The forest entry and ward server require a verified Supabase account across environments.

## Tasks

- [x] 1. Require a verified account before scene entry.
    - _Requirements: 2.1, 2.2, 3.1_
    - `OnlineAccount` validates restored identity and `ForestLogin` gates entry on a live session.
- [x] 2. Scope browser checkpoints and ward recovery to the account.
    - _Requirements: 2.4, 3.2_
    - `accountCheckpointStorage` isolates account keys while keeping existing save formats and legacy bytes.
- [x] 3. Verify room tokens and require matching recovery ownership.
    - _Requirements: 2.3, 3.3_
    - `WardAccount.mjs` validates Supabase identity and the reconnect path checks account ownership.
- [x] 4. Document environment values and run account and ward checks.
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 3.1, 3.2, 3.3_
    - [Deployment](../../../docs/DEPLOYMENT.md) · [Verification](../../../docs/TASKS.md)
- [ ] 5. Repeat live account sync and reconnect with dedicated test accounts against the target deployment.
    - _Requirements: 2.1, 2.3, 2.4, 3.2, 3.3_
    - [Hosted validation](../../../docs/TASKS.md#next-validation)
