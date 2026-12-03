# Bugfix Requirements Document

## Introduction

Localhost and hosted builds share the Supabase authentication and account ownership contract.

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN Vite development has no Supabase configuration THEN the forest accepts well-formed credentials and enters without a provider session.

1.2 WHEN validation of a stored session cannot reach Supabase THEN the browser can enter using unverified saved identity data.

1.3 WHEN a client calls Colyseus matchmaking directly THEN the server can issue a seat without a signed-in Supabase account.

1.4 WHEN different accounts share a browser THEN browser-wide checkpoint and ward-recovery keys can mix their state.

### Expected Behavior (Correct)

2.1 WHEN anyone enters on localhost or a hosted build THEN THE SYSTEM SHALL require Supabase sign-in, registration with an issued session, or a provider-validated restored session.

2.2 IF Supabase is missing or unreachable during entry THEN THE SYSTEM SHALL keep the player at sign-in and allow retry. Temporary failure SHALL preserve a stored candidate for later validation.

2.3 WHEN creating, joining or resuming a ward THEN THE SYSTEM SHALL validate the access token with Supabase using the room server. Reconnect SHALL require the same account and an active Colyseus recovery token.

2.4 WHEN a verified account uses browser saves or ward recovery THEN THE SYSTEM SHALL scope the local keys to that account. Unowned legacy slots SHALL remain untouched.

### Unchanged Behavior (Regression Prevention)

3.1 WHEN Supabase requires email confirmation THEN THE SYSTEM SHALL remain on the sign-in board until a session exists.

3.2 WHEN a verified player saves THEN THE SYSTEM SHALL keep existing checkpoint formats and the local-first fallback, and continue to sync through owner-scoped Supabase RPCs.

3.3 WHEN two verified players match THEN THE SYSTEM SHALL continue to use Colyseus for the live ward and preserve the two-minute reconnect window.
