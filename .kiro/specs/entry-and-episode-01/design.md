# Forest Entry and Episode One Design

## Entry (`src/entry/`)

`main.ts` boots one PlayCanvas `AppBase`. `Game.ts` preloads only the two shared forest character rigs before `ForestEntrance.ts` runs the 44-second, six-phase presentation (`ForestTimeline`, `ForestAudio`, `ForestScene`, `ForestCamera`, `ForestPerformers`, `ForestBridge`, `ForestDungeon`, `ForestGoblin`, `forestScare`). `forestBoardProjection.ts` maps the four corners of the turning timber sign to a CSS homography for `ForestLogin.ts` and `ForestAuthentication.ts` (backed by `OnlineAccount.ts`). On authenticated entry, `ForestEntrance` disposes entry entities, meshes, audio, and listeners, then `AssetManager.ts` loads the remaining Episode One assets.

## Episode One (`src/episodes/episode-01/` & `src/scenes/`)

`FoundationScene.ts` composes either `tideline` or `beach-arrival` from `FoundationState.ts` snapshots and shared systems (`InteractionSystem`, `DialogueSystem`, `CutsceneSystem`, `QuestSystem`, `InventorySystem`, `SaveSystem`).

- **Café & City:** `OpeningPrototype.ts`, `CafeDressing.ts`, `CafeTelevision.ts`, `CafeSurroundings.ts`, `restaurantLayout.ts`, and `StreetLife.ts` / `StreetVehicle.ts` build Tideline, the four open restaurants, 45 sidewalk walkers, 10 crossers, and 14 Porsche vehicles. `ControlPractice.ts` gates departure on real movement/look input; `StreetEntry.ts` and `BeachEntrance.ts` manage directions, passes, and queue handoff.
- **Beach & Evacuation:** `BeachArrival.ts`, `BeachDressing.ts`, `BeachWater.ts`, `BeachNavigation.ts`, and `BeachLife.ts` stream visible rigs from the ~600-person population, animate rides/swimmers on shared wave heights, and route the solid companion (`CompanionController.ts`). `BeachWave.ts`, `WaveProgress.ts`, `WaveSurge.ts`, `WaveBirds.ts`, `WaveCrowd.ts`, `WaveCamera.ts`, and `WaveAudio.ts` run the automatic warning, player-controlled evacuation (`EvacuationRoute.ts`), separation, fall, blinking blackout, and `WaveEndPanel.ts` recovery into `hospital-coop`.
