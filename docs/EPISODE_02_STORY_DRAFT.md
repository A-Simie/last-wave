# Last Wave Episode Two Story Draft

**Working title: The City Beneath the Trees**  
**Draft date: 18 November 2026**  
**Status: detailed narrative proposal for review. This document does not authorize later-zone implementation.**

**Prototype note, 27 November 2026:** a bounded South Ward interior now implements Clues 01–03, the breaker/service-exit puzzle and a separate Episode Two checkpoint. It does not implement the full awakening described below, hospital grounds, Lantern Hub or the measured two-zone feasibility slice. See `EPISODE_02_SOUTH_WARD_HANDOFF.md` for exact substitutions and acceptance limits.

Episode Two begins when the player wakes in the hospital after the beach evacuation and blackout. It follows their escape into a vast, wooded Kiroween City, their first meeting with another real player, and a cooperative investigation across ten major clues. The missing beach friend remains the emotional reason to keep searching. The growing relationship between the two players gives that search its heart.

This proposal follows the original hospital and Kiroween material in `Last_Wave_Episode_01_Story_and_Level_Design.docx`, the social-discovery principles in `Last_Wave_Game_Design_Bible_and_Build_Tracker.docx`, and the implemented blackout described in `EPISODE_01.md`. New dialogue, named locations, supporting characters, clue details and ending beats below are proposed additions.

The user's revised episode boundary moves the previously planned hospital and city introduction into Episode Two. The original DOCX files remain preserved historical drafts. This document also expands their compact town into the much larger city requested for this episode. These are narrative revisions, not claims that the existing game already contains these places or multiplayer.

## 1. The story promise

The last thing the player remembers is a voice calling through the crowd. Their friend was behind them. Then there was the falling sign, the sand against their face, and someone approaching through the blur.

They wake beneath a cracked hospital ceiling, with a number where their name should be.

Outside, a city is preparing for Halloween. Children carry paper lanterns. A baker argues with a delivery driver. Someone is repairing a wooden balcony above a bus stop. People seem to have lives, errands and tomorrow's plans.

But trees grow through the bus shelter. An oak splits a former traffic island. Old wooden houses lean against the concrete remains of apartment buildings. A glass office tower rises above the canopy with branches spreading through its empty floors.

The player remembers a modern coast only hours ago. This place looks as though a forest has been living inside it for generations.

No one offers a reliable explanation.

The central questions are: Where is the missing friend? Who brought the player here? Why do records mention Subjects 017 and 018 before the incident? Why is contact between them forbidden? And why does an entire city appear comfortable living around these questions?

The episode answers one immediate question: the player is not the only survivor looking for someone. It gives the pair a credible next destination without settling the truth behind the wave, the hospital, or their apparent shared history.

## 2. Kiroween as a large playable city

### The visual identity

Kiroween combines weathered timber architecture with an unmistakable modern city underneath. Its ordinary homes have pitched roofs, patched shutters, porches, outside stairs, wooden fences and warm kitchens. Some sit on stone foundations. Others occupy the stripped ground floors of former shops or apartment blocks.

The forest grows throughout this urban structure. Thick roots buckle former avenues; vines cross pedestrian bridges; ferns fill station platforms; huge trunks rise inside courtyards. Modern remnants remain readable: road markings, parking signs, lift doors, rooftop water tanks, tram cables, advertisement frames and abandoned escalators.

Residents have adapted. A root becomes a bench. A hollow ground floor becomes a market passage. Wooden walkways rise above flooded streets. A repaired tram line passes between trees. Electric lamps and hand-lit lanterns share the same square.

Halloween belongs to the residents' daily culture. There are imperfect paper bats, carved pumpkins, masks drying above shops, porch lanterns and bunting tangled in ivy. Some streets feel welcoming; others feel watched. The whole city should not become an empty haunted attraction.

The forest entrance supplies a visual reference for mist, timber, trees, warm lights and watching darkness. Similarity does not establish that the two unidentified intro figures are these protagonists, or that the intro forest is geographically part of Kiroween.

### Proposed scale and travel experience

**Revised 2026-11-19 for feasible execution.** The earlier 2.4 km by 1.8 km (about 4.3 km²) single connected city has been replaced. The game today runs one 320 x 240 m street area (about 0.08 km²) and one 240 x 48 m beach, each as its own replaceable scene, and sustained frame time on target devices is still unmeasured (headless Chrome sampled about 5 fps on the beach). A city fifty times larger would need open-world streaming the project does not have.

The city is instead built as **six streamed zones**, each a separate scene that the existing `SceneManager` can build, validate and replace, joined by short black or tram-ride handoffs like the beach admission loading screen. No zone exceeds the proven **320 x 240 m** footprint, and most are smaller. Together the zones hold about **0.25 to 0.3 km² of walkable ground**, plus a **non-walkable skyline and forest backdrop** so the wooded city still reads as large.

| Zone (one scene) | Walkable size target                    | Districts it contains                               |
| ---------------- | --------------------------------------- | --------------------------------------------------- |
| South Ward       | hospital interior + 160 x 120 m grounds | South Ward                                          |
| Lantern Hub      | up to 320 x 240 m                       | Lantern Quarter, Hearth Row                         |
| Transit Gardens  | up to 240 x 180 m                       | Old Transit District, Glasshouse Gardens            |
| Canal Works      | up to 240 x 180 m                       | Timberworks, Drowned Exchange                       |
| Crown Heights    | up to 160 x 120 m                       | Crown Heights (civic archive, library, canopy view) |
| Festival Grounds | up to 200 x 150 m                       | Festival Grounds, observation room below            |

The nine named districts below are kept as story places and clue locations. Each belongs to exactly one zone above. The hospital is still the southern start, and a player still reaches the festival by a long cross-city journey, but that journey is a sequence of zone handoffs rather than one continuous walk.

Feasibility rules for this plan:

- The first build is a **vertical slice of South Ward plus Lantern Hub**. Frame time, memory and load time are measured on a representative phone and laptop before any further zone is built. Zone sizes, populations and the number of furnished interiors shrink if the slice misses budget.
- Each zone reuses the existing asset pipeline: prepared GLBs, shared rigs, baked relaxed locomotion, batching and scene-owned resource release. A zone needs no new runtime dependency.
- Only the ten clue locations, the four quest locations and a handful of social stops are fully furnished. Other buildings are exteriors with believable doors, courtyards and routes.
- Resident counts start near the street area's 45 walkers and are reduced further where needed. Crowds stay deterministic and distance-culled.

A full investigation is planned as **about 1.5 to 2.5 km of walking** across the zones, including a few optional detours. Repaired trams and discovered shortcuts shorten repeat journeys. The provisional story target is **90 to 150 minutes**, divided into short saved sessions at each zone boundary. These are planning targets only. Travel speed, puzzle time and social stops need playtesting before the duration is accepted.

An individual clue location should usually have something worth doing nearby: a conversation, a small activity, a shortcut, a scenic stop, an alternate route or evidence that helps interpret another district. The pair should not spend most of the episode crossing empty ground.

### The districts

| District             | Character and landmarks                                                                                           | Story role                                               |
| -------------------- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| South Ward           | Hospital wings, staff houses, laundry courts, wooded ambulance roads and a huge plane tree above the service exit | Awakening, first three clues and independent escape      |
| Lantern Quarter      | Crooked wooden homes, porches, the food market, Lantern Square and a clock with mismatched faces                  | Water, map, missing-person lead and first player meeting |
| Hearth Row           | Large residential neighborhood with courtyards, an inn, workshops and raised footpaths                            | Safe room, caretaker errand and an early return hub      |
| Old Transit District | Tram depot, abandoned bus concourse, root-filled boulevard and a repaired passenger platform                      | Cross-city movement and the survivor transport record    |
| Glasshouse Gardens   | Public park, greenhouse, former shopping arcade and a tower wrapped in flowering vines                            | Evidence about the city's changing landscape             |
| Timberworks          | Sawmill sheds, repair yards, canal warehouses and surviving concrete loading bays                                 | A parcel trail and a cooperative delivery puzzle         |
| Drowned Exchange     | Flooded former business district with wooden walkways above submerged roads                                       | Radio evidence and a quieter, more unsettling expedition |
| Crown Heights        | Hillside houses, a civic archive, old library and views across the canopy                                         | Compare records and discover the route beneath the city  |
| Festival Grounds     | A large square, old event hall, outdoor stage and a banyan growing through a former car park                      | Community activity, invitation and finale                |

These are neighborhoods of one city, grouped into the six streamed zones above. Within a zone, trees, canal bridges, residential streets and parks connect the districts and offer more than one route. Between zones, a tram ride, canal ferry, hillside stair or road gate leads to the next scene, and some of these reopen during the investigation. Story gates can protect a specific archive or service entrance without blocking the whole city behind a linear sequence.

The outer limits of each zone use comprehensible geography: an impassable canal reach, collapsed viaduct, steep wooded ridge or closed utility perimeter, with the skyline and forest continuing beyond as backdrop. A sign and map explain these limits before the player reaches them. Nearby side paths return toward useful streets. Avoid abrupt invisible walls at the end of a short avenue.

## 3. Act One — Patient Unknown

### Scene One — A room that has been used recently

Blackness gives way to a monitor's slow beep. There is a brief memory of surf, followed by the creak of something wooden. The image resolves into a stained ceiling, a curtain rail and daylight moving through leaves beyond a high window.

The hospital is old, but this room has been used recently. A clear patch interrupts the dust on the bedside table. There is water in a cup. The blanket has been tucked under one side of the mattress. Someone has cared for the player, or arranged the room to look that way.

**INTERCOM:** “Patient status… unknown. Observation protocol… resumed.”

The player sits up, removes the remaining medical attachments through a brief non-graphic action, and stands when ready. There is no countdown and no immediate pursuing enemy. Control returns early so the room feels like a place to investigate.

The first objective reads: **Find out where you are.**

A bedside flashlight, simple clothing and recovered belongings allow movement through the ward. The earlier bag, phone and admission history remain part of the character's story. If possessions are temporarily stored in a cabinet, the player reclaims them; the episode should not silently erase them. The phone shows no ordinary service and cannot establish the date.

### Clue 01 — The numbered wristband

**Location:** On the player's wrist, inspected beside the hospital bed.

The band bears the hospital emblem, **PATIENT 017**, and a recovery notation. The name space is blank. A faint line underneath reads **PAIR STATUS: ACTIVE**.

**Discovery view:** The camera settles on the wrist. An enlarged wristband appears against a softened background, turns slowly enough to reveal its underside, and stops with the printed number facing the reader. A highlight moves once over the unusual pairing field. The complete text is available immediately.

**On-screen description:** “A hospital wristband identifying you as Patient 017. Your name is missing. Someone has marked a pairing status as active, but the band gives no explanation.”

**PLAYER:** “A number. They gave me a number.”

**What it establishes:** Someone assigned this identity to the character. It does not prove the identity is truthful, or explain the pairing.

**Next lead:** The matching emblem appears above the ward office.

### Scene Two — The patient file

The ward office sits beyond a corridor lined with old room signs. Roots press against a window, but someone has swept the central walkway. A procedure tray holds ordinary instruments and a folded cloth; it suggests treatment without depicting or confirming what happened.

At the desk, an opened drawer contains a thin file. The cover has the same emblem as the wristband.

### Clue 02 — The restricted patient file

**Location:** Ward office desk, South Ward.

The file preserves the original draft's key wording:

> KIROWEEN MEDICAL RESEARCH DIVISION  
> PATIENT 017 — RECOVERED  
> NAME — REDACTED  
> PROCEDURE — NEURAL MEMORY SUPPRESSION  
> PAIRING STATUS — ACTIVE  
> SECONDARY SUBJECT — 018  
> DO NOT PERMIT CONTACT BETWEEN SUBJECTS 017 AND 018

A handwritten observation says that the patient regained consciousness earlier than expected. Several pages have been removed.

**Discovery view:** The folder opens in the foreground. Pages turn once, redactions remain visible, and the camera settles on the contact restriction. The display offers readable text beside the page rather than requiring the player to decipher a small texture.

**On-screen description:** “A restricted file claiming that Patient 017 underwent a memory-related procedure. It links your record to Subject 018 and forbids contact. Pages are missing, and the document's claims remain unverified.”

**PLAYER:** “Subject 018? …Who is that?”

The journal records **a claim in a document**, not a confirmed medical diagnosis or an explanation of the disaster. The player can wonder whether 018 is the beach friend; the story does not answer yet.

**Next lead:** A handwritten reference directs staff to the security desk for a transfer record.

### Scene Three — Partial power

The service door has no power. A maintenance note on a hallway board explains three clearly labeled circuits. The player follows signs to the maintenance room and restores only the necessary section.

The flashlight, procedure tray, maintenance note and keycard remain inspectable story objects and tools. They support the hospital sequence without inflating the main investigation above ten major clues.

The circuit puzzle teaches observation rather than trial-and-error punishment. Labels, diagrams and a plain-language hint communicate the solution without needing sound or color alone. Repeated mistakes offer help and do not destroy progress.

When power returns, a security monitor wakes. A wheeled trolley moves somewhere beyond the wall. The player can investigate its sound, but finds only a half-open storage door.

### Clue 03 — The earlier transfer recording

**Location:** Security station, South Ward.

The monitor shows two occupied beds passing beneath a ceiling camera. The faces are obscured. A frame labels the transfer **017 / 018**. Its displayed date precedes the beach incident as the protagonist remembers it.

**Discovery view:** A short recording plays inside an enlarged monitor frame. It can pause, replay and switch to a transcript. The timestamp and transfer labels are enlarged together. A journal comparison places the remembered event and the recorded date alongside one another, clearly marked as conflicting sources.

**On-screen description:** “Security footage labels two transferred patients as 017 and 018. The displayed date is earlier than your remembered beach evacuation. The clock, labels, recording or memory may be unreliable.”

**PLAYER:** “That can’t be right. We were at the beach…”

The footage does not identify the approaching figure from the blackout. A shape reflected in the security glass adds unease without supplying an answer.

A recorder stored with the security equipment contains a damaged copy of the transfer audio. The player takes it for later playback, preserving the original draft's hospital device. The nearby keycard opens the service exit.

**Act transition:** The player steps into daylight beneath an enormous tree. There is no obligatory chase. The first three clues and escape have been found independently; no stranger is required to finish the hospital.

## 4. Act Two — A city preparing for a celebration

### Scene Four — Welcome to Kiroween

The road outside bends beyond the hospital grounds. At first it looks like a forest path. Then the player notices a central road marking under moss, an old bus shelter and a wooden house built around the broken base of a modern streetlight.

From a rise, the camera reveals the city. Roofs stretch between tree crowns. A tram crosses a distant bridge. Beyond it, buildings continue toward a wooded hill and the skeleton of a glass tower. The player can see several places they will eventually visit.

A repaired roadside sign reads:

**WELCOME TO KIROWEEN CITY — WHERE EVERY NIGHT HAS A STORY.**

The player walks to a food stall in Lantern Quarter. The original vendor exchange remains the foundation of the conversation.

**PLAYER:** “Excuse me. Where am I?”

**VENDOR:** “Kiroween City. You must be new around here.”

**PLAYER:** “There was a wave. At the beach. People were running…”

**VENDOR:** “A wave?”

**PLAYER:** “A huge one. I woke up in a hospital.”

The vendor looks toward South Ward, then moves a cup into the shade.

**VENDOR:** “You should get some rest. You don’t look well.”

The silence afterward carries more weight than a threatening speech. The vendor provides water and a city map through **A Stranger in Town**. Essential water and navigation do not depend on grinding for money.

The map reveals a much larger city than the player has walked so far. Nearby streets are named; distant districts have landmarks and readable routes. The game introduces bearings without instantly marking the exact position of every clue.

A watching stranger stands beyond the stalls. When approached, they leave through an ordinary public passage. This is an authored NPC, visually and interactively distinct from a real player.

### Scene Five — A safe place to return

A caretaker named **Mara** offers a room at **Hearth House** in return for delivering a parcel to a repair workshop. This continues **Somewhere to Stay**. Mara is tired, practical and difficult to read, but does not speak only in riddles.

**MARA:** “You can ask the whole city questions. You’ll still need somewhere to put your coat.”

The room has a bed, wardrobe, table, storage and a window above a courtyard. It becomes a reliable personal recovery space. The two real players do not have to share a bedroom or permit one another into a private room. A public sitting room downstairs later provides a shared investigation table.

The parcel delivery offers the first look at Hearth Row and Timberworks. It unlocks a return shortcut and introduces the repairer who will matter later. It does not require a partner before matchmaking has been offered.

### Clue 04 — The missing-person photograph

**Location:** Lantern Square noticeboard, beside public transport routes and festival notices.

Under a newer poster lies a damaged photograph of two people near a seaside railing. Their faces cannot be identified reliably. A cropped detail resembles the protagonist's recovered beach belongings. A handwritten note on the reverse says: **“If either returns, leave word at the old exchange.”**

The associated notice includes **018** in a reference field. The player cannot determine who wrote it or whether its subjects are the fictional beach friends.

**Discovery view:** The photograph lifts clear of the board, turns to show the handwritten reverse, then offers a comparison with the hospital file. The matching reference is highlighted only after the player inspects both.

**On-screen description:** “A weathered photograph attached to a missing-person notice. Its reference includes 018, and a message points toward the old exchange. The photograph is too damaged to confirm either person's identity.”

**PLAYER:** “Someone else has been looking.”

This begins **Missing Since the Wave** and gives the protagonist a reason to seek another survivor without asserting that they already know the next real player.

## 5. Act Three — The second survivor

### Where multiplayer enters the story

After the hospital and first city lead, the player can investigate the hospital recorder in their room. It plays a damaged message naming Subject 018 and a warning that contact must be prevented. A fragment appears to show another occupied room. The face remains obscured.

This adapts the original city's finale into Episode Two's multiplayer invitation. Its threatening broadcast is something the characters receive; it is not an objective statement from the narrator.

The player is offered an explicit choice to investigate with another player, use an available friend invitation, or continue alone. Matchmaking is outside the fiction and clearly explained. A mysterious hospital order is never treated as permission to connect someone to a stranger.

While waiting, the player can explore, finish the safe-room errand or revisit clues. The city does not freeze, and no fake human conversation fills the wait.

### Scene Six — Two people under the clock

For a paired session, the rendezvous is Lantern Square's public clock shelter. Each player has reached the hospital escape and noticeboard lead independently.

One character carries the protagonist's 017 evidence. The complementary perspective carries a restricted record assigning 018 and a differently damaged portion of the transfer material. Those are session narrative roles; neither user's existing character history or collected evidence is erased to force a match. The story and any later implementation must account for matching compatible perspectives or showing clearly attributed alternate records.

Rain begins lightly against the shelter roof. Both players can see the other's public display name and a clear real-player indicator. Neither is confused with the watching NPC.

The scene offers suggested lines that either player may choose, edit where supported, or ignore:

**PLAYER A:** “Did you come from the hospital?”

**PLAYER B:** “I was about to ask you the same thing.”

**PLAYER A:** “What number did they give you?”

The paired characters compare records. This can happen through a simple shared-evidence action and readable preset responses. Voice chat is not required.

**Suggested response:** “My file says we're not supposed to meet.”

**Suggested reply:** “Then we should probably find out who wrote it.”

The actual users remain free to be suspicious, quiet, amused or welcoming. Cinematic dialogue must not force them to confess trust, affection or a personal history.

The scene ends with the shared objective: **Follow the transfer trail. Find out why your records are linked.**

### What cooperation means here

The pair has different evidence details, viewing angles and opportunities to help. They can travel together, briefly split up, mark a meeting point, share a clue and discuss a contradiction. Essential information becomes available in a shared casebook once disclosed through the investigation; it is not permanently locked inside one person's chat history.

There is no race to grab an item first. A shared discovery gives both eligible participants credit and an independent readable copy. A partner who is elsewhere sees a discreet notification and can open the discovery later. A full-screen clue view never interrupts a player in the middle of moving across a walkway.

Leaving, muting, blocking, reconnecting or changing partner must preserve the individual's discoveries. A person can complete the story alone through alternative puzzle interactions and public records. Any temporary assistance is clearly identified as game assistance, never presented as an undisclosed real player.

The six remaining clues create reasons to cooperate, while the wider city supplies room for ordinary conversation. Optional prompts concern the immediate experience: which route to take, which place seems trustworthy, whether to stop for food, which mask to make. Real names, exact birthdays, addresses and romantic disclosure are not objectives.

## 6. Act Four — Following the transfer trail

The investigation now opens into three branches. **Clues 05 and 06** form the transport-and-landscape branch. **Clues 07 and 08** form the parcel-and-communications branch. Either branch may be explored first, and the pair can alternate between them. Their combined findings lead to Clue 09 at the civic archive. Festival preparations can begin during these journeys; Clue 10 becomes meaningful after the archive comparison.

### Clue 05 — The midnight transport ledger

**Location:** Dispatch office at the old tram depot, Old Transit District.

The depot occupies a broad former interchange. Trams sit beneath trees growing through the canopy roof. One maintained line still carries residents between districts. It is a useful transport hub, not just a locked puzzle room.

A retired dispatcher remembers hospital deliveries but insists that passenger names were never written down. Two cabinets contain separated route and cargo records. One player can read a route board while the other checks the ledger; a solo player can pin both views for comparison.

They identify an entry for two covered hospital transfers, marked **017 / 018**, dispatched toward the exchange. One line says **“Received before intake.”** A departure stamp resembles the hospital recording's conflicting date.

**Discovery view:** The bound ledger opens over a depot map. A route is traced in ink from South Ward to the exchange, stopping where a page has been cut away. The text remains available as a complete transcript.

**On-screen description:** “A depot ledger records two hospital transfers linked to 017 and 018. Its route leads toward the old exchange, but the receiving entry is missing. The phrase ‘received before intake’ creates another unresolved contradiction.”

**Suggested conversation:** “Do you think the date is wrong, or the story we remember?”

**Discovery reward:** A repaired public tram connection makes later travel easier. The route clue also names a gardens maintenance stop used by the transfer service.

**What remains uncertain:** The book does not prove that these transported people were the players, or that its entries were made honestly.

### Clue 06 — The pressed leaf and survey sheet

**Location:** Former municipal greenhouse, Glasshouse Gardens.

The gardens spread through a former shopping precinct. Trees occupy its central atrium. The pair can walk a shaded ground route or follow a maintained upper gallery with views across roofs. Both reach the greenhouse without precision jumping.

A gardener is caring for saplings beside plants that have split the building's stone beds. They dismiss the idea that the city is abandoned: “You don't keep a place alive by leaving it alone.”

The transfer stop appears on a preserved municipal survey. A pressed leaf is attached to the sheet with an old photograph. The photograph shows a largely unobstructed modern boulevard. The survey records planting where a huge tree now stands. Several dates have been overwritten.

**Discovery view:** The pressed leaf turns in a gentle light, then settles over the sheet. The old photograph and present view can be compared with a simple slider. The journal names the same building features visible in both.

**On-screen description:** “A municipal survey links today's wooded streets to an earlier modern boulevard. Its photograph confirms the location, but altered dates prevent a reliable measure of how long the transformation took.”

**Suggested conversation:** “If this is the same street, how long have we been gone?”

**Story purpose:** The trees are part of the mystery and the city's lived history. Their scale is not explained away as decorative scenery. The clue establishes a changed landscape without confirming accelerated growth, time travel, or a particular length of unconsciousness.

**Next lead:** A survey stamp identifies an archive collection in Crown Heights.

### Clue 07 — The returned parcel label

**Location:** Canal sorting room in Timberworks, reached through the caretaker's delivery contact.

Timberworks is loud and useful: saws, handcarts, repairs, stacked boards and residents making new paths through old infrastructure. A canal warehouse has become a community workshop. Its sorting room keeps returned parcels for people who never collected them.

The repairer introduced by Mara recognizes the hospital emblem on the player's file. A sealed return box carries the same symbol but is addressed to **Hearth House**, the player's safe-room building.

To reach it, the pair restores a short manual loading platform. One player checks the marked cradle positions while the other operates a lever. The task uses ordinary observation and clear confirmation, with a solo latch alternative. It cannot trap one character behind an irreversible door.

Inside the box is a replacement recorder component and an old forwarding label with two recipient fields. Each field has a subject number. Both personal names have been removed.

**Discovery view:** The parcel rotates, its old label peels back in a short animation, and the earlier destination becomes visible. Two address layers can then be inspected separately.

**On-screen description:** “A returned parcel addressed to Hearth House contains equipment compatible with the hospital recorder. An older label lists two recipients by number. Someone connected the hospital, the exchange and your present refuge before your arrival.”

**Suggested conversation:** “Did she offer us a room because we needed one, or because she expected us?”

**Story purpose:** Suspicion reaches a place that felt safe. It does not automatically make Mara an enemy. Asked about it, she says the inn has received unclaimed hospital property for years and offers to show its storage book.

Her answer gives a further checkable lead, rather than punishing the players for asking.

### Clue 08 — The interrupted radio message

**Location:** Upper communications room at the old exchange, Drowned Exchange.

The approach is a substantial journey through canal crossings and former business streets. Water reflects office facades above timber walkways. Families still occupy some upper floors. A small tea stall under a stairwell establishes that this district has residents, not only danger.

The pair reaches the exchange through a dry public stair. A submerged lower entrance is clearly unavailable; the story never asks them to enter dangerous floodwater to obtain mandatory evidence.

The recorder component restores a damaged local message. One character can align a visible tuning scale while the other compares a printed channel list. Both have the full text alternative. There is no mandatory listening test.

**RECORDED VOICE:** “If either of you reaches the city, don't follow the lower road. The invitation is a route. Keep it until the bells.”

The signal breaks. Another voice says only: **“They're asking about the beach.”**

**Discovery view:** A lit waveform moves across the recovered recorder. Subtitles appear alongside a stable transcript, and the player can replay any sentence. The device turns just enough to show the matching parcel connector.

**On-screen description:** “A damaged message addresses two arrivals and describes an invitation as a route. It warns against the lower road and mentions the beach. The voices are unidentified, and the message may be incomplete.”

The protagonist may think a voice sounds familiar. The draft must not confirm it as the beach friend. Hope is the scene's emotional beat, not an identity reveal.

**Next lead:** Compare the exchange's service designation and the gardens survey at the civic archive. The warning also gives a practical reason to inspect routes carefully.

### The return to Hearth House

After the two branches, the shared sitting room becomes a place to breathe. Rain moves across the window; someone downstairs is preparing festival food. The characters have enough evidence to form competing explanations and too little to settle them.

Mara lets them inspect the property book. It supports her account of unclaimed parcels but has gaps. She answers what she knows about the city and admits where she does not know. Her partial helpfulness should feel more human than a stock sinister innkeeper.

**MARA:** “People arrive here with stories. Some keep telling them. Some get tired.”

An optional response asks, “Did anyone come looking for us?” She answers that someone asked about two hospital arrivals, but she cannot identify them. This advances curiosity without confirming the watcher, the voice or the missing friend as the same person.

This is a good stopping point for a session. No real-time deadline expires while players are away.

## 7. Act Five — What lies under the roots

### Clue 09 — The service blueprint

**Location:** Civic archive reading room, Crown Heights.

The archive occupies a former library extended with timber galleries around a large indoor tree. Outside, the hillside offers a view across districts the pair has already visited. The hospital is visible in the distance, giving the journey a physical history.

An archivist helps locate records using the survey stamp, transit route and exchange designation. The pair lays these sources across a city plan. Their cooperation is interpretive: one notices a renamed street, the other notices an unchanged utility number.

The resulting blueprint shows an older service passage connecting the hospital transfer route, the exchange and the building now used for the festival. A marked crossing matches the message's warning about the lower road.

**Discovery view:** A folded blueprint spreads across the screen. Current streets remain visible while an older service layer fades in. The discovered connections appear only after the relevant sources are compared. All route labels are also listed in text.

**On-screen description:** “A service plan connects the hospital, old exchange and festival hall beneath today's streets. Public maps omit this route. Its markings suggest that the invitation may identify a particular entrance.”

**Suggested conversation:** “We haven't been following separate clues. We've been following one route.”

**What it establishes:** A physical connection exists on the plan. It does not prove the passage remains open, who controls it, or whether the city was built around a deliberate experiment.

The archivist advises checking the public festival entrance first. The pair does not have to descend into an unknown tunnel immediately. They leave with a concrete destination and a reason to finish the invitation quest.

### Scene Seven — Helping the city celebrate

**The Kiroween Invitation** retains the original community task: help prepare the event venue and receive entry. Earlier journeys introduce the preparations; the pair can already have helped before reaching the archive.

At the Festival Grounds, the investigation pauses long enough for ordinary activity. People need lanterns carried, paper masks hung and a seating area arranged around exposed roots. These tasks are short and varied rather than a large materials grind.

Players can choose a decoration color or a mask design from gameplay options. Agreed choices appear in their event area. This gives them something personal to notice together without requiring real-world information.

**Optional prompt:** “Which corner would you actually sit in?”

Finishing preparations earns the invitation. Nobody must buy expensive clothes, pay an entry fee or disclose personal details. Once earned, it cannot be lost.

### Clue 10 — The Kiroween invitation

**Location:** Festival hall entrance, awarded by the event organizer after preparations.

The invitation looks ordinary at first: thick cream paper, a pumpkin seal, the event name and evening entry instructions. Its watermark contains the hospital emblem.

The two complementary perspectives expose different printed details. One copy shows a root pattern; the other has a narrow sequence of service numbers. In the shared inspection, these correspond to the blueprint's marked doors. A solo investigation can compare a duplicate retained in the organizer's public register.

**Discovery view:** The invitation rises into view, its seal catches the light, and the paper turns to reveal the watermark. When compared with the second copy or register, the route markings align over the blueprint. A short line travels toward a door beneath the hall; a readable route summary follows.

**On-screen description:** “A festival invitation bearing the hospital emblem. Compared with the service blueprint and its companion record, it identifies an entrance beneath the hall. The public celebration and the hospital share a connection that remains unexplained.”

**Suggested conversation:** “Someone wanted us here. That doesn't mean we have to do what they expect.”

The invitation completes the ten-clue collection. It does not unlock the finale merely because it was picked up: the casebook must also contain the other nine clues and the route comparison. A polite reminder identifies any missing district or unresolved comparison.

## 8. Act Six — Beneath the festival

### Scene Eight — A room for two

The final sequence begins when the investigation is complete and the participating players are ready. The festival does not end because one person takes longer reading. Its bells are a story event triggered at this boundary, not a real-world appointment players can miss.

There is a short period to enjoy the public celebration. Players can sit, watch lanterns, revisit an NPC or finish a conversation. The atmosphere recalls the ordinary beach interval, but the pair now knows how much uncertainty can hide beneath an ordinary afternoon.

At the appointed story moment, the invitation route points to a maintained stair below the hall. Staff recognize the invitation and permit access. There is no forced kidnapping and no sudden assumption that either real player has betrayed the other.

Below the hall is a former municipal observation room. Roots press through its walls, but some equipment is running. Two empty chairs face a screen. Files have recently been removed from a cabinet.

A recording begins when the pair chooses to inspect it.

**RECORDED VOICE:** “If you're seeing this together, at least one restriction has failed.”

The screen shows the two hospital beds from a different angle. One portion of the image is damaged. The players still cannot identify who filmed it or determine whether it is authentic.

**RECORDED VOICE:** “Do not assume the person you remember is the person you're looking at. Do not assume the record is telling you the truth.”

The message breaks before it can explain itself. An incoming transmission briefly displays the beach evacuation route, then a side entrance marked on the recovered plan. A recent-looking annotation reads: **TRANSFER CONTINUED — NORTH GATE.** Its timestamp is absent.

This is a new lead, not an eleventh collectible. The finale records it as the next objective attached to the completed case.

The protagonist hears a fragment resembling the friend's last call. It is too short to authenticate. The second character's perspective receives a different recognizable fragment. Both can share what they heard; transcripts preserve the distinction without making audio mandatory.

### The closing choice

The pair can select an immediate approach: leave by the public stair and prepare, or inspect the marked exit together. Both preserve progress and lead to the same episode boundary. The choice expresses caution or curiosity; it does not determine which player is loyal or erase anyone's work.

The marked exit leads into a fenced garden passage beneath towering trees. Through the gate, the northern city continues: streetlights, timber roofs, elevated roads and another district beyond the mist. Kiroween still looks larger than the investigation completed inside it.

**New objective:** **Find the North Gate transfer point. Search for the missing survivor.**

The watching stranger is visible for a moment across an upper walkway. Their presence remains an observation, not confirmation that they arranged the wave or hospital procedures.

The pair can acknowledge the lead with suggested lines:

**PLAYER A:** “I still don't know who brought us here.”

**PLAYER B:** “But we know where to look next.”

These lines are optional. The actual players can choose their own response, or simply stand together at the gate.

The camera rises enough to show the festival lights under the canopy and the wider inhabited city beyond. It returns control for a short quiet closing beat before the episode-complete screen.

**END OF EPISODE TWO — THE CITY BENEATH THE TREES.**

The next episode has a destination and an unresolved emotional goal. The beach friend's fate, the hospital's authority, the nature of the pairing and the city's transformation remain open.

## 9. How every clue appears on screen

The clue display is a small animated discovery scene followed by an inspectable, readable evidence view. It should make each find feel important without taking control away for a long film.

1. **Discovery in the world.** A hand reaches for the document, the object lifts, or the character leans toward a fixed monitor. Objects too large to carry remain in place; the journal keeps their recording or transcription.
2. **A brief reveal.** The object turns, unfolds, opens or lights up for roughly two to four seconds. Each clue uses an appropriate action rather than the same spinning pickup effect. The player can skip or reduce this movement.
3. **A stable inspection.** The view stops moving. The clue's title, full readable description and source location appear beside it. Small details can be enlarged without hiding the transcript.
4. **Evidence and interpretation.** Separate text states what was observed and what remains uncertain. A hospital claim is not silently promoted into story truth.
5. **A useful next step.** The journal suggests a district, person or comparison. It does not need to reveal the exact location of the next object immediately.
6. **A permanent casebook entry.** The player can close the view at once and reopen the clue later. The journal retains the description, transcript, discovered comparison and collection status.

For multiplayer, the finder receives the immediate presentation. A nearby partner may choose to join the inspection. A distant or busy partner gets **“New evidence shared — open when ready.”** Their copy contains the full clue even if they missed the animation. Both receive clear credit; collecting evidence never becomes a competition.

Personal inspection does not freeze the other human player's city. A shared story presentation begins only when both are ready, with reconnect and leave recovery planned separately. Quiet clue positions and a brief interaction hold keep reading manageable; closing the view always returns control promptly.

Reduced-motion mode uses a still, fully readable reveal. Captions and transcripts cover spoken recordings. Text size, contrast and input prompts support desktop and mobile use. Mandatory facts never depend on a flashing detail, tiny texture, stereo audio or color alone.

Example display copy:

> **CLUE 07 OF 10 — RETURNED PARCEL LABEL**  
> Found at: Timberworks canal sorting room  
> A returned hospital parcel names Hearth House as its destination. Beneath the newer label are two numbered recipients.  
> **Observed:** The parcel connects the hospital, recorder equipment and inn.  
> **Uncertain:** Who addressed it, when it was sent, and whether the caretaker knew its contents.  
> **Next step:** Repair the recorder and compare the exchange message.  
> **Actions:** Inspect · Read text · Share view · Close

## 10. The ten-clue casebook at a glance

| No. | Major clue                    | Place                    | Main contribution                                                |
| --- | ----------------------------- | ------------------------ | ---------------------------------------------------------------- |
| 01  | Numbered wristband            | Hospital bed             | Introduces the assigned 017 identity and pairing notation        |
| 02  | Restricted patient file       | Ward office              | Introduces 018, alleged memory procedure and forbidden contact   |
| 03  | Earlier transfer recording    | Security station         | Establishes the first recorded-date contradiction                |
| 04  | Missing-person photograph     | Lantern Square           | Connects the city search to 018 and the exchange                 |
| 05  | Midnight transport ledger     | Tram depot               | Traces the two numbered transfers across the city                |
| 06  | Pressed leaf and survey sheet | Municipal greenhouse     | Documents an earlier modern streetscape and uncertain chronology |
| 07  | Returned parcel label         | Timberworks sorting room | Links hospital equipment to the safe-room building               |
| 08  | Interrupted radio message     | Old exchange             | Connects the invitation, beach questions and route warning       |
| 09  | Service blueprint             | Civic archive            | Relates the hospital, exchange and hall through an older route   |
| 10  | Kiroween invitation           | Festival hall            | Identifies the entrance for the final investigation              |

The flashlight, map, maintenance note, keycard, supplies and recorder component are supporting tools or inspectable objects. Optional notes may add atmosphere, but the main tracker remains exactly **ten major clues**. Nothing hides an unannounced eleventh mandatory pickup.

## 11. Life between the clues

The large city needs social reasons to stay in it. Between investigation beats, the pair can share a tram ride, stop at a wooden café, sit beside a canal, watch a repair crew, make masks, help hang lanterns or compare the view from Crown Heights. These moments are optional and available at different points in the investigation.

Residents have grounded routines. Vendors pack up and reopen; deliveries reach workshops; a public tram returns; families cross the square; event staff move furniture. Essential quest contacts remain reachable through a posted return time, another staff member or a saved conversation, rather than disappearing and blocking progress.

The wider streets include occupied homes, courtyards and activities away from the ten exact clue positions. Optional exploration can reveal a rooftop garden, an old cinema foyer, an elevated footpath or a tree-filled underground entrance. Such places reward curiosity through city history or a pleasant stop, without requiring a much larger collectible checklist.

Transport and shortcuts respect the city's scale. The pair first experiences a district by moving through it; later tram travel or a mapped shortcut cuts repetitive journeys. There is no invisible teleport at every doorway, and no obligation to spend half an hour retracing a route just to ask one question.

The tone alternates between warmth and doubt. A friendly meal can sit beside a suspicious noticeboard. A frightening recording can be followed by a quiet walk home. Constant chases would crowd out the conversations the game exists to make possible.

## 12. Progression and narrative continuity

**Independent opening:** Hospital awakening → Clues 01–03 → escape → water/map → safe-room introduction and Clue 04. The parcel errand can finish before or after the noticeboard lead.

**Meeting:** Recorder transmission → optional pairing → public rendezvous and evidence comparison. Solo investigation remains a supported narrative route.

**Open investigation:** Transport/gardens branch, Clues 05–06, and parcel/exchange branch, Clues 07–08, can be pursued in either order. Within each branch, the first clue supplies the second clue's lead or required tool. Festival preparation and city activities can overlap these journeys.

**Convergence:** Compare both branches at the archive → Clue 09 → complete festival preparation and interpret Clue 10 → confirm all ten clues → ready together → observation-room finale.

Discovery order and interpretations remain visible in the journal. Core evidence survives leaving a session. A late or replacement partner can review the shared case and keep their own earned records; the story does not demand that everyone repeat the hospital on every rematch.

Proposed recovery boundaries include waking, hospital escape, safe-room access, each major clue, pairing or return, and the finale. These are design intentions for a later task. This draft does not change the game's existing version-5 checkpoint format or claim that local saves already support multiplayer.

The canon guardrails remain:

- The beach opening involved fictional friends. A new human partner is a real stranger unless the users already know one another outside the story. The paired characters' apparent history remains unresolved.
- Subject 018's identity is a lead and a record assignment, not proof that the matched user is the same person as the beach friend.
- The original blackout silhouette, intro figures, hospital voice and watching stranger are not identified by this draft as one person or as confirmed villains.
- Documents, dates, recordings and remembered fragments may be unreliable. Contradictions are retained in the casebook rather than resolved by unsupported narration.
- The wave is a fictional disaster or anomaly. The heatwave bulletin does not scientifically explain it, and fleeing inland remains the correct response to the earlier retreating sea.
- The trees have visibly transformed a modern city. The episode establishes that change without settling its mechanism or timescale.
- Cooperation creates opportunities for friendship and trust. Romance and personal disclosure are never conditions of story progress.

## 13. Decisions for the next writing pass

This draft supplies a complete proposed episode, including a beginning, ten major discoveries, multiplayer entry, investigation structure and ending. Its new supporting names and locations can be revised without changing that structure.

The next writing pass should settle the complementary 017/018 perspective scripts, a private author timeline behind the conflicting records, and precise clue text that supports that timeline without revealing it too early. It should also refine the route map and travel-time targets so the large city remains interesting at the actual movement speeds chosen later.

No cause for the wave, final identity for the missing friend, or definitive explanation of the city is locked here. No hospital, city, multiplayer, asset, save or backend implementation has been made as part of this writing task.
