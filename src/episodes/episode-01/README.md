# Episode One

The playable route goes from Tideline café through Seafront Avenue, beach admission, three free-order beach discoveries, evacuation, and blackout. [Player route](../../../docs/GAME_DESIGN.md#episode-01--the-day-the-ocean-disappeared)

| Area | Owner |
| --- | --- |
| Café introduction, the reporter’s bulletin, and friend dialogue | [Opening](opening.ts) and [OpeningPrototype](OpeningPrototype.ts) |
| Street lessons, directions, tickets, and queue | [Entry data](entry.ts) and [StreetEntryProgress](StreetEntryProgress.ts) |
| Beach activities, population, and water | [Beach quest](beach.ts) and [BeachLife](BeachLife.ts) |
| Wave timing, crowd, and evacuation | [Wave data](wave.ts), [WaveProgress](WaveProgress.ts), and [BeachWave](BeachWave.ts) |

[FoundationScene](../../scenes/FoundationScene.ts) composes the playable areas. [Game](../../core/Game.ts) commits scene transitions and integrates the automatic Episode One checkpoint at the beach arrival and after blackout. Use the [Kiro spec](../../../.kiro/specs/entry-and-episode-01/tasks.md) and [verification guide](../../../docs/TASKS.md) for changes.
