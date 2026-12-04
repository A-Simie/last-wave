# Gameplay systems

Shared interaction, dialogue, quest, inventory, and save systems are used by both episodes. Episode content supplies data and scenes own rendering and resource lifetimes.

- `SaveSystem.ts` validates and migrates Episode One checkpoints. `EpisodeOneCheckpoint.ts` writes the automatic beach and blackout checkpoints.
- `accountCheckpointStorage.ts` scopes browser storage to the verified account.
- `Game.ts` coordinates scene commits and cloud persistence. Active hospital progression is owned by the Colyseus room.

[Architecture](../../docs/ARCHITECTURE.md) · [Verification](../../docs/TASKS.md)
