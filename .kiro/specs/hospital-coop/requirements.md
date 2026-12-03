# Cooperative hospital requirements

## R1 - Continuous story

When a player enters Episode Two after the blackout, the lobby shall automatically match them with a second live player in the public pool. The lobby shall show search progress, allow cancellation and offer a retry on failure. The game shall open the hospital when both players have joined the same room. Both players shall retain the same preceding story. Legacy local saves shall remain compatible and preserved.

## R2 - Separate exploration

The hospital shall have five floors with twelve rooms in each wing per floor, including intentionally sealed medical vignettes. Episode Two shall begin on floor 5 and descend through floors 4, 3, and 2 to the ground/bottom floor 1. Players shall awaken in different wings and remain physically separated until the bottom floor. Each floor shall offer searchable rooms, distinct evidence locations and departmental dressing. Only the current floor shall occupy the client's render/physics world.

## R3 - Reciprocal progression

Players shall discover initial evidence locally, then use physical ward phones to exchange clues required by the opposite player. Each floor shall require reciprocal authorization before descending one floor. The server shall reject skipped floors, remote interactions and invalid movement. Optional discoveries and completed-floor evidence shall survive reconnect.

## R4 - Communication

Phones shall introduce communication through crackling audio, support microphone voice plus text fallback, and stop media/signaling when phone use ends or focus is lost. The receiver shall distinguish waiting for the other phone, waiting for microphone consent, connecting voice and connected voice. Microphone denial or failed voice setup shall leave text usable. Public voice across restricted networks shall support server-issued TURN credentials without embedding secrets in browser code.

## R5 - Reunion and escape

Only on the bottom/ground floor 1 shall the players see their partner and reach separate surge circuits. Both shall sustain the required hold simultaneously before the exit unlocks. Disconnect, pause or releasing a circuit shall cancel an incomplete hold.

## R6 - Horror and accessibility

Rooms shall contain readable dark lighting, varied flicker and Halloween medical props including blood, covered bodies, coffins, skulls, skeletons, candles and webs. Reduced motion shall suppress flicker; shared mute and focus/pause safeguards shall remain functional. The intro scene and dialogue shall remain visible.

## R7 - Movement and performance

Shift shall visibly increase native Episode Two movement and select running animation within the authority speed budget. Cafe-to-beach transitions shall avoid synchronous mass rig construction. Nearby moving beach characters shall retain animation, the crowd shall preserve logical activity, and water shall retain smooth shared height sampling. Route hints shall never cross blocked solids.

## R8 - Deployability and honest evidence

The project shall provide deployable game and separate NestJS/PostgreSQL configuration, with optional coturn. Supabase Auth and owner-scoped cloud checkpoints shall provide required online registration/sign-in and cross-device Episode 1/Episode 2 save restore. Production entry shall not offer unauthenticated guest access; the only exception shall be the development-build local preview described in `../online-accounts-and-backend/requirements.md` R1, which creates no account and syncs nothing. Versioned local checkpoints remain available to signed-in players as a local fallback. Documentation shall distinguish implemented code, automated verification, real browser acceptance and unverified WAN/device/database behavior. The `.kiro/` directory shall contain active specs, steering and useful hooks; no generated submission history shall be presented as actual Kiro use.
