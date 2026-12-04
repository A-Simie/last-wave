# Networking and accounts

- `OnlineAccount.ts` owns Supabase sign-in, provider-validated session restore, and account checkpoint sync.
- `HospitalSession.ts` owns the automatic Colyseus search, room snapshots, movement trail submission, and reconnect handling.
- `HospitalPhone.ts` owns proximity-gated signaling, microphone consent, WebRTC media, text, evidence, and cleanup.

`server/HospitalRun.ts` is authoritative for movement and play state. `server/WardAccount.mjs` validates admission. The optional NestJS bridge issues ICE configuration and archives snapshots. See [architecture](../../docs/ARCHITECTURE.md), [deployment](../../docs/DEPLOYMENT.md), and [verification](../../docs/TASKS.md).
