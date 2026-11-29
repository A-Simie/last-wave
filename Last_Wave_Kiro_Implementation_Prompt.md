# Last Wave | Master implementation prompt for Kiro

Implement this brief in the existing Last Wave PlayCanvas + Vite project. Deliver working changes through the game's normal entry points. The three outcomes are a believable South Ward, one navigation system across all playable scenes, and one neatly designed Halloween modal family across the game. Work through all three and verify them together.

## 1. Start from the actual game

Read the repository instructions, Kiro specs and steering, Episode 01 notes, Episode 02 South Ward handoff and the current scene builders. Trace the actual scene registry, objective state, player heading, input stack, save/load, casebook, HUD and modal entry points. Use the project's package manager and existing GLB pipeline. Record a short baseline inventory of playable scenes, existing overlays and their controls so a scene or reopened dialog cannot quietly miss the redesign.

Use the Episode Two draft for story intent. Use the current handoff and running code for what is playable today. The implemented hospital slice includes three clues, partial power, the service exit and a separate checkpoint. Preserve the existing player-controlled exploration order wherever the game allows it. Future city zones, online pairing and a full cinematic awakening belong to separate work. Make future implemented zones able to register with the common map and modal system.

### Visual references

Open the following references if available. These are private owner links. If the IDE cannot open them, use the PNGs attached to the task under these names. The layouts, behaviours and colours below are sufficient to implement the feature independently.

| Reference | Use |
|---|---|
| [Silent Ward, Last Light](https://chatgpt.com/library?file_id=libfile_040054da02f0819190a1669ff997bb53&account_id=personal) | Room composition, leaf-filtered daylight, bed and lamp silhouettes, dark corridor |
| [Coastal town ticket minimap](https://chatgpt.com/library?file_id=libfile_cfb41691b9d48191b8d970af312c87ca&account_id=personal) | Circular top-right radar, player arrow, route, destination caption |
| [Halloween wristband clue dossier](https://chatgpt.com/library?file_id=libfile_68528ce065d48191af79bf9fad115665&account_id=personal) | Copper-edged case file, restrained seasonal ornament and physical evidence presentation |
| [Episode Two story draft](https://chatgpt.com/library?file_id=libfile_f754e9bcf5588191bbddf5fa4f21c994&account_id=personal) | Hospital atmosphere, clue discoveries and continuity |

Render the UI from live game data. Use the concept images as art direction only. The radar's illustrated neighbourhood is illustrative; actual geometry and reachable routes come from the level.

## 2. Assets the IDE can fetch

Use the individual GLBs below. Download once into the project's existing static asset layout, with descriptive filenames. Load local URLs at runtime. The publisher identifies the selected models as CC0. Keep a small source record alongside acquired assets for maintenance. Free commercial use, modification and redistribution are allowed under that dedication. These are generally simplified meshes. Treat scale, material response, lighting and prop placement as part of the visual work.

| Local filename | Direct GLB | Intended use |
|---|---|---|
| ward-bed.glb | https://cdn.3dassets.dev/assets/23588/v1/model.glb | Patient 017’s adjustable recovery bed |
| gurney.glb | https://cdn.3dassets.dev/assets/23598/v1/model.glb | Corridor transport stretcher |
| privacy-screen.glb | https://cdn.3dassets.dev/assets/23599/v1/model.glb | Folding three-panel divider |
| iv-stand.glb | https://cdn.3dassets.dev/assets/23594/v1/model.glb | Hanging drip bags beside the bed |
| bedside-cabinet.glb | https://cdn.3dassets.dev/assets/23593/v1/model.glb | Locker and water cup |
| patient-monitor.glb | https://cdn.3dassets.dev/assets/23589/v1/model.glb | Bedside monitor |
| surgical-lamp.glb | https://cdn.3dassets.dev/assets/23611/v1/model.glb | Ceiling-mounted twin-head lamp |
| operating-table.glb | https://cdn.3dassets.dev/assets/23610/v1/model.glb | Procedure bay's articulated table |
| instrument-trolley.glb | https://cdn.3dassets.dev/assets/16767/v1/model.glb | Tray and folded cloth |
| carved-pumpkin.glb | https://cdn.3dassets.dev/assets/27302/v1/model.glb | Seasonal world prop for an existing public-facing spot such as the beach booth |
| six-bed-ward.glb | https://cdn.3dassets.dev/assets/23663/v1/model.glb | Optional assembled layout reference |
| operating-theatre.glb | https://cdn.3dassets.dev/assets/23665/v1/model.glb | Optional assembled procedure-room reference |

**Pack, licence and engine links**

- [Hospital Wards and Clinic Operations](https://3dassets.dev/packs/hospital-wards-and-clinic-operations) offers additional curtains, room fittings, partitions and equipment. Select only the pieces used by a scene.
- [Jack-o’-lantern source](https://3dassets.dev/assets/halloween-slasher-street-jack-o-lantern-hollow-eyes-5bc5cf27) and [Hollowwick Halloween catalogue](https://3dassets.dev/packs/hollowwick-halloween). The [machine-readable Halloween catalogue](https://3dassets.dev/api/v1/packs/hollowwick-halloween) is available if an additional seasonal prop is needed.
- [CC0 dedication](https://creativecommons.org/publicdomain/zero/1.0/), [PlayCanvas GLB guidance](https://developer.playcanvas.com/user-manual/assets/models/exporting/) and [PlayCanvas Editor Asset Store](https://developer.playcanvas.com/user-manual/editor/assets/asset-store/).
- [The Pixel Lab image reference](https://www.thepixellab.net/free-3d-models-hospital-room-items) shows the desired proportions and finishes. Its redistribution restriction makes it unsuitable as the source of raw files for this brief.

Inspect each selected download before committing it. Check the HTTP response, GLB header, materials, bounds, orientation and scale next to the existing player. If a URL fails, use its publisher catalogue to recover the matching CC0 asset and verify the new source. Report unresolved assets by name. Avoid importing assembled rooms on top of individual props. For the UI pumpkin use the existing Last Wave brand mark or draw an original lightweight stamp. Draw bat silhouettes and a corner web locally as simple decorative paths. No external icon font, image host or separate 3D HUD renderer is needed.

## 3. South Ward | Patient Unknown

**First playable view.** Frame the bed on the left, the overhead lamp above it and the corridor opening on the right. From a standing spawn, favour a natural shoulder-height angle that leaves the first interaction visible. If the scene already supports a waking view, open on the cracked ceiling and curtain rail, then settle into the existing controls. Keep the playable opening and existing camera modes functional.

**Dress a room that someone has recently used.** Give the bed an uneven faded-blue blanket tucked on one side. Turn the cabinet so the glass of water catches the window light. Leave a wiped patch under it. A drip stand and working bedside monitor belong at the headboard. Park the screen partly open so the player can step through the gap. Place the surgical table and instrument trolley in the existing procedure area. Swing the ceiling lamp above the work surface and give it a visible pool of light. Scale doors, wheels, handrails and bed height against the actual player. Use simple colliders and walk the route with the normal camera.

**Light the investigation.** High-window daylight filtered by leaves should reveal the wristband and bed linen. Use faded green paint, off-white tile, dull metal and scuffed linoleum. Localise grime to joints, corners and old leaks. Leave the far storage recess dark, with the main walking surface readable even on a small display. A thin strip of light across the office emblem gives the band a visual connection to the next room. Keep security dark until its circuit is restored. Once power returns, the monitor glow should be visible from the corridor. Reserve the warm pumpkin glow for places where a person would reasonably leave a decoration.

**Preserve the mystery.** The wristband identifies 017 and says the pair is active. The office file introduces 018 and the contact restriction. The transfer footage shows two obscured patients and a date that conflicts with memory. Preserve existing canonical wording and the distinction between observation and inference. Maintain the existing breaker, keycard/service-door rules, flashlight, recordings and checkpoint behaviour as implemented. Let captions and visible state changes carry important audio cues. Neither the environment nor the HUD should reveal who 018 is.

## 4. Shared radar and expanded map | Every playable scene

Mount the radar once in the shared gameplay HUD and supply data on each scene entry. Cover every playable scene found in the registry, including indoor scenes and playable transition spaces. Hide or suspend it for existing non-playable cinematics, loading screens and full-screen overlays as appropriate. Restore it automatically on return to play. Remove the old objective card wherever the radar takes its place and keep the full mission text, pass/credit requirements, objective progress and Replay intro action reachable through the relevant existing UI.

| Scene context | Geography to draw | Objective behaviour |
|---|---|---|
| Seafront Avenue and other street scenes | Roads, walkable pavements, crossings, building footprints and coastline where present | Route to the actual customer side of the ticket booth for the two passes |
| Beach | Sand, waterline, entrances and existing walkable connections | Track the current beach objective only when the game exposes a destination |
| South Ward and other interiors | Walkable floor, walls, rooms, doors, corridors and reachable connections on the active floor | Reflect breaker-controlled doors and revealed clues. Respect the ability to explore objectives in any supported order |
| Other playable scenes | Actual traversable layout at a scale suited to its size | With no active destination, continue showing surroundings and player heading |
| Implemented zone handoff | Current zone and its discovered connection | Lead to the correct exit; resolve a fresh local route after entry into the next zone |

**One geographic model.** Both map views consume the same scene ID, world-to-map projection, bounds, floor, player anchor, camera-independent character heading, disclosed points of interest and walkable links. Derive outlines from existing level definitions. Where the project has only detailed decorative meshes, author a small plan against measured world anchors and keep that plan with the scene. Verify orientation using three known locations. World +Z is not necessarily north. Check actual axis conventions before setting transforms.

**Compact radar.** Anchor it in the top-right safe area. Start around 180–210 CSS pixels on desktop, scale down on mobile and check thumb-control clearance. Draw pale roads, grey footprints, teal water and a sand edge. Use a north-up view, rotating white player arrow, amber route and a distinct objective glyph. South Ward uses interior geometry at room scale. Show a rim indicator for an offscreen target and one short caption such as “Ticket booth · 8 m”. Derive and round the distance from the actual route. Omit route and distance gracefully until an eligible objective exists.

**Routing.** Use existing pathfinding if suitable. Otherwise connect a small set of verified walkable junctions, doorways, crossings and interaction approaches for each supported scene. Route to the interaction radius on the accessible side. Recalculate on target, access-state or scene change and significant deviation. If a route cannot currently be walked, show a known prerequisite or a last-known destination according to journal knowledge. Never invent a straight route through walls, locked doors or water. Retire completed markers, including after loading an older save.

**Expanded view.** M on keyboard or tapping the radar opens a larger map with pan, zoom, recenter, player position and the tracked destination. Include discovered district names and known exits where supported. Keep Episode 01's coastline and Episode 02's city separate in the player's chronology. Use the real scene registry for surrounding areas. Respect spoilers and reveal rules. Escape, M or the visible Close control returns to the prior state. Resolve conflicting bindings centrally. Consume map gestures, wheel events and keyboard navigation while the map owns focus.

## 5. Shared Halloween modal family | Across the game

Apply a common frame to all existing modal surfaces. Audit clues, journal/casebook, inventory/bag, controls, save/load, confirmations, expanded map and any other gameplay dialogs discovered in the repo. Integrate through the current UI framework. Share tokens, focus management, scrolling, header and close controls. Keep each dialog's content, actions, depth and information hierarchy appropriate to its task.

**Visual recipe.** Start with pine #10231E, deep shadow #0B1714, ivory #F2EBDD, antique copper #B47C48, amber #E8AC59 and muted sage #ACC4B8. Verify contrast in the real interface. Use a fine copper border, restrained corner details, a small carved-pumpkin stamp and at most one fine cobweb or pair of paper bats in the header margin. Prefer existing typefaces. A serif display title, readable body and monospace evidence text can echo the reference. Standardise padding and title alignment. Give buttons obvious hover, keyboard-focus, pressed and disabled states. Leave map geography, input fields and evidence text clear of ornaments.

**Clue inspection.** From top to bottom: clue number and review state, title and location, evidence object, description, Observed / Uncertain / Next step, optional quote and interaction hint. Pull text and review state from the existing clue record. Render the full evidence transcript as selectable text. Reopening from the casebook should use the same renderer as first discovery.
- Wristband: a curved ivory band with fastening holes, fine wear and the existing hospital emblem on dark burgundy cloth. Keep the blank name and pairing line visible and legible.
- Restricted file: an open folder with redactions and missing-page cues. Make the contact restriction readable and keep the file's claims attributed to the document.
- Transfer recording: a security-monitor frame with available replay, pause and transcript actions. Keep transfer labels and conflicting timestamp readable.
- Future implemented clues can supply their own evidence treatment through the same layout. Keep the ten-clue story total and existing collection state.

**Other dialogs.** The journal uses its space for entries and evidence details. Save/load gives slot identity, timestamp and destructive-action wording priority. Controls keep bindings easy to scan. The expanded map uses the widest content area and minimal ornament. A compact confirmation only needs the header stamp, message and actions. Build one reusable family without imposing the clue evidence layout on unrelated screens.

**Input and readability.** On narrow screens stack the evidence rows, keep touch targets comfortably sized and give long content a scrollable body. Test long transcripts and enlarged text. Set a clear accessible dialog title, move keyboard focus into the modal and return it to the opener when closed. In nested dialogs, Escape closes the topmost one first. Preserve native Enter activation on focused controls. Keep the clue's existing close shortcuts where compatible. Provide a static, immediate evidence reveal for reduced motion. Use a brief optional reveal only on first discovery. A second press or tap used to dismiss a dialog must not accidentally interact with the world behind it.

## 6. Integration, performance and acceptance

Load scene-owned props on scene entry and release resources through the existing lifecycle. Reuse shared meshes and materials. Prefer baked/static lighting and a selective shadow-casting lamp. Start with a subtle emissive monitor. Cache map geometry, update dynamic markers independently and avoid a second live 3D camera for the radar. Preserve existing saves and transitions. Compare before/after frame time, load time and downloaded bytes on the same device and route; distinguish browser emulation from hardware measurements.

Run the project's existing build, lint/type checks and relevant tests using its documented commands. Check these cases through normal game entry points:

1. Make a scene-by-scene coverage table. Enter every currently playable scene and verify both radar views show the correct geography, player and orientation. Orbit the camera, turn the player, approach a boundary and return after a save/load. Check for stale markers and duplicate HUD instances.
2. From Seafront Avenue follow the actual route to the ticket seller, buy the two passes and verify the route clears or advances. Enter the beach and confirm new geometry. Test with no active objective.
3. From the South Ward checkpoint inspect the wristband, read the file, operate the breaker and review the recording. Walk through the service exit under the existing conditions. Verify collision, darkness, flashlight readability, clue discovery, objective updates and checkpoint reload. Check a blocked route before power and the accessible route after power.
4. Check the shared modal on first discovery, journal re-open, controls, save/load, inventory, map and a confirmation wherever those surfaces exist. Verify keyboard, touch, narrow portrait, desktop landscape, reduced motion and overflow. Opening a map from another overlay must restore the correct previous focus and input context.
5. Capture representative running-game screenshots of South Ward, outdoor and indoor radar, expanded map, wristband and a non-clue modal. Record scene coverage, files changed, downloaded assets, checks run and any genuinely unverified behaviour. Use the actual resulting game for screenshots and measurements.

Complete the implementation and exercise it. If assets or a device are unavailable, finish the independently testable work and identify the precise gap in the handoff.

