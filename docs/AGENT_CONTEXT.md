# Contributor context

Current scope. Both episodes are playable. Episode One runs from forest sign-in through the café, street, beach, evacuation, and blackout. Episode Two automatically pairs two live accounts, starts in separate wings on Floor 5, and ends at the shared escape on Floor 1.

The social premise is two strangers getting to know each other through play. Reciprocal clues give them a reason to talk, and they first see each other after working together through the hospital.

- [Architecture](ARCHITECTURE.md) owns system boundaries and source locations. [Deployment](DEPLOYMENT.md) owns service configuration. [Verification](TASKS.md) owns dated test evidence and open checks.
- Keep PlayCanvas changes in the existing scene and player owners. Shared gameplay systems handle data-driven interactions, dialogue, quests, inventory, and save validation.
- Supabase Auth gates local and hosted entry. Account-scoped browser backups and Supabase checkpoints are separate from in-memory Colyseus run state and the optional NestJS archive.
- Colyseus owns movement, station actions, phone exchange, descent, reconnect, and exit authority. Each browser renders one hospital floor. Layout and station changes must agree with shared collision data.
- On task close, check the most relevant [Kiro spec](../.kiro/README.md), update [TASKS.md](TASKS.md) with observed results, and keep any remaining check specific to its environment.
