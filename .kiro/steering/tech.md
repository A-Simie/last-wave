---
inclusion: always
---

# Engineering and verification

Use TypeScript, Vite, pnpm and the installed PlayCanvas Engine APIs. Preserve the generated third-person controller. Keep rendering, state, reusable interactions and UI separate. Avoid new dependencies unless necessary. Runtime assets require source/license records; never expose server secrets to Vite.

Colyseus owns authoritative movement, floor progression, reciprocal phone exchanges and the dual circuit. Player registration and account-owned episode checkpoints use optional Supabase Auth/Postgres through `src/networking/OnlineAccount.ts` and the RLS migration in `supabase/`; local slots remain the offline fallback. The separate sibling `../last-wave-backend` owns server-side room snapshots and optional TURN credentials. Live rooms are in memory; persisted snapshots do not imply automatic restart restoration. The browser may contain only the Supabase publishable/anon key, never a service-role secret.

Stream one hospital floor at local coordinates. Do not construct all 120 rooms simultaneously. Keep server collision, client geometry and station anchors aligned. Retain Episode One save compatibility and raw local save slots. Never fix a navigation failure by weakening movement authority or collision checks.

Run `node scripts/kiro-workflow.mjs verify` after a task, then appropriate build and muted isolated browser checks. Close only browsers/servers created for the task. Do not stop an existing user server. Verify native Shift input and real two-client networking where possible; label source analysis separately from runtime evidence.
