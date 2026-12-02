# Forest Entry and Episode One Requirements

## R1 - Forest bridge and dungeon login reveal

The single PlayCanvas application shall open automatically into the forest entrance, loading only the shared character rigs and forest assets first. Two figures shall cross the wooden bridge over the 13.2 m dungeon pit before the camera descends to the Halloween-decorated bottom (dungeon masonry, goblin sentries, pumpkins, skeletons, webs, torches) and a physical timber board turns to reveal the perspective-projected HTML sign-in form. Autoplay-blocked audio shall never block visual progression, and reduced-motion or returning visitors shall reach the login board directly with an optional replay.

## R2 - Authenticated entry and cloud/local persistence

Public entry shall require Supabase Auth registration or sign-in (with dev-only local preview under `import.meta.env.DEV`), with no unauthenticated guest bypass. Signing in shall prepare Episode One assets, sync owner-scoped cloud checkpoints when online, and preserve versioned browser-local checkpoints as fallback.

## R3 - Tideline café opening and control lessons

Inside Tideline café, **Play story** shall play the 15.4-second Elizabeth Lee / VOA climate bulletin with captions, followed by reader-paced friend dialogue, bag/phone pickup, and actual movement/look/interact lessons before unlocking **Head outside**. Optional Guide dialogue and the **Signal check** quest/journal clue shall remain available in the courtyard.

## R4 - Seafront Avenue, restaurants and beach admission

Outside Tideline, the 320×240 m city shall feature supplied houses/shops, four walkable open restaurant interiors, circulating pedestrians, Porsche traffic with drivers, pedestrian directions, an officer plaza cinematic, a 10-credit booth pass purchase, and a marked queue that stages and validates beach arrival.

## R5 - Living beach, discoveries, wave evacuation and blackout

The 240×48 m beach shall support streamed beachgoers, calm procedural water with shared swimmer/ride height sampling, and three free-order discoveries (friend conversation, citrus waters, shoreline observation). Three unpaused seconds after all three discoveries, the retreating-water warning shall play automatically, return movement control for player-guided evacuation up the dune ramp, stage friend separation and the falling sign, and transition through the blinking blackout to recovery and Episode Two pairing.

## R6 - Shared accessibility, pause and save invariants

Focus/background loss and modal dialogs shall pause media, gameplay, and rendering while preserving state. Reduced-motion mode shall keep cameras and lighting steady. Version-5 checkpoints shall validate geometry, migrate versions 1–4 safely in memory, and preserve Episode One progress into Episode Two.
