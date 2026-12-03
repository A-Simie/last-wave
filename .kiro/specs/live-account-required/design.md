# Bugfix Design Document

## Overview

Apply one authentication policy to the forest, checkpoint ownership, and Colyseus entry across environments.

## Fix Implementation

`OnlineAccount` activates stored sessions after `/auth/v1/user` confirms the provider identity. `ForestLogin`, `ForestEntrance` and `Game` gate entry on the same account instance. Episode One and Episode Two keep their existing serializers and use account-scoped browser backup keys.

The browser attaches the Supabase access token to the room reservation request in an Authorization header. `WardAccount` resolves the actor with `/auth/v1/user`. The room uses that identity for seat ownership and checks it again when the client requests reconnection. Colyseus still issues and consumes its own room capabilities. `/health` remains available for service checks.

## Correctness Properties

**Property 1: Entry requires a verified account.** Invalid credentials, unavailable configuration, a failed provider restore and a missing room token leave entry closed. _Validates: 2.1, 2.2, 2.3, 3.1._

**Property 2: Account recovery preserves ownership.** A second account cannot read another local backup or resume its ward. A valid same-account reconnect and owner-scoped remote save remain usable. _Validates: 2.3, 2.4, 3.2, 3.3._

## Testing Strategy

Exercise rejected and verified entry, verify request headers and account slots, run a real Colyseus room against an isolated Supabase-shaped fixture, and separately probe the configured hosted Supabase service. Record hosted acceptance limits in `docs/TASKS.md`.
