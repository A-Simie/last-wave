# Last Wave

A browser-based, stylized third-person social-discovery game built with **PlayCanvas Engine, TypeScript, Vite, and pnpm**, starting from the official PlayCanvas Third-Person Controller starter.

Prepared runtime assets are versioned under `public/assets/`. Raw downloads and offline preparation materials in `asset-library/`, `New FIles/` and `Sign-login/` stay local and are excluded from Git. A fresh clone can build/test using the prepared assets; regeneration requires restoring the source library separately.

## Current playable experience

**Last Wave** spans two complete playable episodes connected by an authoritative cooperative multiplayer server (`pnpm server`) and Supabase account persistence:

1. **Forest Dungeon Login & Episode One** — An atmospheric 44-second forest bridge and dungeon pit entrance leading to a perspective-projected sign-in board, followed by **Tideline café → guided Seafront Avenue (with walkable restaurant interiors & Porsche traffic) → living beach → automatic tsunami warning → playable evacuation → blinking blackout**.
2. **Episode Two — Five-Floor Cooperative Kiroween Hospital** — Players awaken in isolated left/right wings on **Floor 5** and descend through Floors 4, 3, and 2 to **Ground Floor 1** for their first reunion and simultaneous dual-circuit escape. Features dark Halloween medical dressing (carved pumpkins, skulls, coffins, skeletons, cobwebs, candles, and flickering fixtures with reduced-motion support), **proximity-gated WebRTC ward phone voice with text fallback**, authoritative Colyseus movement/puzzle validation (`server/HospitalRun.ts`), and single-floor geometry streaming (`src/scenes/PairedHospitalScene.ts`).

### Kiro spec-driven workflow (`.kiro/`)

Episode One was built mainly without `.kiro` specs, while Episode Two (the cooperative hospital, ward communications, dark Halloween theming, and online persistence) was built with `.kiro/` specs, steering rules, and automated verification hooks. See [`.kiro/README.md`](.kiro/README.md) and [the workflow comparison](docs/KIRO_WORKFLOW_COMPARISON.md) for the engineering breakdown, active specs, and hooks.

**Start here if you are reviewing the code:** [Where the engineering is](docs/HIGHLIGHTS.md) · [Verification evidence](docs/evidence/README.md)

[Project checklist and verification](docs/TASKS.md) · [Architecture and project structure](docs/ARCHITECTURE.md) · [Contributor handoff](docs/AGENT_CONTEXT.md).

### Play from the café to the blackout

1. The forest opens automatically. If the browser blocks sound, choose **Play with sound** or **Watch muted**. Watch the 44-second entrance or choose **Skip intro**. The timber sign reveals the sign-in board. Sign in with a Supabase account in local and hosted builds, then choose **Play story** in the café. If confirmation is enabled, confirm a new account by email before signing in. Reduced-motion visits and visitors who chose Always skip see the board directly.
2. Watch the 15.4-second climate report presented by **Elizabeth Lee / Voice of America**. It advances to the conversation automatically; **Skip bulletin** advances immediately. Read the four friend replies using **Next**, then **Let’s go**. **Skip intro** or Esc also hands over to gameplay.
3. **CC** starts enabled. **Sound** mutes both tracks and keeps subtitles readable; **Retry playback** recovers failed media. **Steady camera** removes camera motion and defaults to your system's reduced-motion preference.
4. Your friend stands and walks outside. Approach the table until **Collect belongings** appears, then press E or tap it to take your bag and phone.
5. Follow the short **move**, **look**, and **interact** lessons. Dismissing a hint releases controls; you must actually walk, turn the camera, and choose **Head outside** at the doorway to progress. Optional TV and attendant conversations remain available.
6. Ask a pedestrian for beach directions and acknowledge the route: **east past Lemon Market, across the quiet side street, then left into the entrance plaza**. Follow the green signs with your friend, who waits and catches up when you run.
7. Talk to the officer at the large arch. The cinematic points out the ticket booth and queue. At the booth on the left, pay the **10 story credits already reserved on your phone** for two protected passes.
8. Join the marked queue on the right. Continue the friend/officer exchange, then **Enter together**. A black Last Wave loading screen leads to the boardwalk and white sand with your friend. A failed handoff offers **Retry entry** or **Back to the queue**.
9. Explore at your own pace. Talk with your friend, accept two included citrus waters from the cart, and look out at the shoreline in any order. The HUD lists the remaining moments and the nearest stop; your friend follows around furniture and passing walkers. **Sound: On / Off** controls the surf/gull ambience; **Enable beach sound** retries unavailable playback.
10. Use **J → Bag / journal** to read your belongings, passes, and clues. **P → Save checkpoint** retains the current area and progress, including each beach discovery. In Tideline, **Replay intro** preserves objectives, items, position, and companion route progress.
11. After all three discoveries, wait three unpaused seconds. The retreating-water, fleeing-birds, pointing-crowd and wave-reveal shots play automatically. Movement controls return for player-controlled evacuation; turn inland and follow the green arrows along the boardwalk and up the dune ramp. The crowd separates you from your friend before a falling sign triggers the fall and blinking blackout.
12. The black ending automatically saves the completed blackout. **Save blackout checkpoint** can retry the save. **Replay wave & evacuation**, **Return to the calm beach**, and **Save / load menu** remain available. **Retry wave** is also available during evacuation.

The **320×240 m city** has 39 collision blocks, 30 of them wearing supplied building models, plus six kiosks, 51 sidewalk walkers, 10 crossing pedestrians, carried umbrellas/briefcases, 16 moving vehicles and animated drivers. The **240×48 m beach** carries roughly 600 people, of whom a streamed subset is visible at any time, with 18 umbrellas, 31 loungers, an attendant, walkers, swimmers, two mounted horses, two quad bikes and two boats. The entrance cross-gate/rear barrier and shoreline fence are open; shallow water has ground support. Runtime assets comprise **142 GLBs and 87.5 MB** under `public/assets/` (37 supplied models, 36 forest, 28 Tideline props, 23 hospital, 13 rigged characters, 4 beach activities, 1 vehicle). The Porsche adapts Lionsharp Studios' model from the supplied PlayCanvas reference under **CC BY-SA 4.0**. Source records and originals live in `asset-library/`; **Save / load → Art & audio credits** lists attribution.

The TV uses credited VOA newsroom footage with the reporter's original voice and six matching caption cues. The source story's fictional coastal bulletin remains available through the optional TV interaction. After the bulletin, the screen loops silently beneath the music. [LW-S004](docs/TASKS.md#lw-s004--wave-panic-and-blackout) completes the warning, evacuation and recoverable blackout. The warning starts automatically three unpaused seconds after all three beach discoveries; warning and blackout shots advance without Next or Skip. The player controls the escape running. The friend is a fictional NPC; the design introduces the real-player meeting in Episode 2.

Switching tabs or focusing another window pauses sound, video, gameplay, and rendering. Returning resumes the same state, including any open menu or developer pause. Reload opens the forest board after a completed entrance; an unplayed checkpoint still waits for **Play story**.

### Controls

Click the scene to capture the mouse. Press **Esc** to release it.

| Input                     | Action                                             |
| ------------------------- | -------------------------------------------------- |
| WASD / arrow keys         | Move relative to camera direction                  |
| Hold Shift while moving   | Run in either episode                              |
| Space                     | Jump                                               |
| Mouse                     | Orbit camera                                       |
| Mouse wheel               | Zoom                                               |
| E                         | Interact while the prompt is visible               |
| J / Journal               | Open or close the inventory and clue journal       |
| P / Save / load           | Open or close checkpoint controls                  |
| Tab / Enter               | Navigate and activate modal controls               |
| Esc                       | Close the active modal or release the mouse        |
| Controls → Restart café   | Start fresh and retain the checkpoint              |
| Play story / Replay intro | Read or replay the opening story sequence          |
| Sound: On / Off           | Toggle the shared café/beach/wave sound preference |
| Retry wave                | Replay the wave warning and evacuation             |

After the opening, click the scene to resume desktop input. Interactions appear near their objects when you are in range. On touch devices, the starter uses left drag to move, right drag to look, a farther left drag to sprint, and a right-side double-tap to jump; tap the interaction button when it appears.

The optional foundation guide and amber signal box remain in the courtyard west of the café, near X=-1.1, Z=-5.5/-3.5. Approach **Guide** to talk. Choose responses with Tab/Enter, click, or touch. Conversations pause player controls and release the mouse. Use a goodbye response, **End conversation**, or Esc to close; click the scene to resume desktop play.

### Signal check quest

1. Talk to the guide. Choose **What should I investigate?**, then **I will check the signal box.**
2. Close the acknowledgement with **On my way.** and inspect the amber signal box using E or the touch button.
3. Return to the guide and choose **I checked the signal box.** to finish.

The HUD tracks the opening, beach-entry objectives, three free-order beach moments, then the evacuation route. Once accepted, **Signal check** appears as a secondary objective in Tideline. Early or repeated actions do not skip ordered objectives. The guide offers reminders while its quest is active and acknowledges completion afterward. **Restart café** or reloading starts fresh progress; **Load checkpoint** restores an explicit save.

### Inventory and clue journal

Inspect the amber signal box to collect the **Signal box note**. The HUD shows the new clue and updates the journal's item count. Press **J** or click/tap **Journal** / **Bag / journal** to read its title, source, and full text. Close with **J**, **Esc**, or **Close journal**; click the scene to resume desktop play. The journal pauses player controls while open and is available after closing any conversation.

The note can be collected before accepting the quest. Repeated inspections keep one copy, and reporting to the guide keeps the note in your journal. The bag and beach passes are protected story items, displayed separately from the clue count. All items and the independent signal quest survive beach entry and checkpoints.

### Checkpoint save/load

Press **P** or click/tap **Save / load** after closing any conversation or journal. The menu suspends player controls and releases the mouse.

- **Save checkpoint** records the current area, safe player position, all four quests, collected item IDs and the before-wave/after-blackout boundary. Saving during evacuation restarts before the warning; offshore positions project to safe beach ground. Each save replaces the one local checkpoint.
- **Load checkpoint** rebuilds the area at the saved position and restores progress. Close the menu to resume; desktop players click the scene to capture the mouse.
- **Controls → Restart café** and page reload start fresh gameplay while keeping the checkpoint available for explicit loading.
- **Delete checkpoint** removes the stored checkpoint while retaining the current playable progress.

The checkpoint belongs to this browser and site origin, including its port. Save manually before leaving. The menu reports missing, damaged, unsupported, or unavailable storage; failed reads or writes retain the current game and any existing checkpoint. Positions must be inside the foundation area and clear of solid geometry. Camera orientation returns to its default and movement starts at rest after loading.

New checkpoints use **version 5**. Valid versions 1–4 migrate in memory on read. Version 1 starts an unplayed opening, and completed version-2 departures receive the three control objectives. Versions 1–3 start with no beach discoveries, and version 4 retains every discovery. All older saves begin before the wave. Historical geometry is validated first. Valid positions newly obstructed by expanded buildings, entrance or beach dressing relocate safely, preserving paid admission and other progress. Beach arrival and completed blackout automatically update the Episode One slot. Loading an **after-blackout** save returns to the ending panel.

## Prerequisites

Node.js 22.23.2 or later and pnpm 9 or later. The lockfile is pnpm v9 format, and `server/index.mjs` imports a TypeScript module directly, which relies on Node's built-in type stripping from 22.18 onward.

## Quick start: Episode One

```bash
pnpm install
pnpm run dev
```

The app opens at <http://localhost:5173>. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env` before starting Vite and sign in with an account from that project. Episode One uses Supabase for account access and checkpoints. Episode Two also needs the room server.

## Quick start: the cooperative hospital

Episode Two needs the authoritative room server, so run two processes in separate terminals:

```bash
pnpm run server   # Colyseus hospital room on port 2567
pnpm run dev      # game on port 5173
```

Open <http://localhost:5173> in **two browser windows** and enter Episode Two in each. Each lobby automatically searches the public pool. The ward opens once both players are matched, with patient 017 in the left wing and patient 018 in the right wing on floor 5.

The two of you hold different halves of each clue. After finding the wristband and file, both players must pick up a wall phone on their current floor. Each player selects **Enable live voice** and allows browser microphone access. Voice requires HTTPS or localhost. Text and evidence sharing work without microphone access. Descend through floors 4, 3 and 2 to ground floor 1, reunite, hold the dual circuit for six seconds and escape.

The client dials `ws://<page hostname>:2567` by default. Set `VITE_MULTIPLAYER_URL` at build time to point elsewhere, and use `wss://` for any hosted deployment.

## Accounts and configuration

Copy `.env.example` to `.env` and set the browser's Supabase URL and publishable or anon key. The local and deployed room servers must verify against the same project.

| Variable | Used by | Purpose |
| --- | --- | --- |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | browser | Supabase Auth sign-in and owner-scoped cloud checkpoints. Publishable/anon key only; a service-role key must never appear here |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | room server | Set on Render to the same project and publishable or anon key. Local `pnpm server` can reuse the browser values from `.env` |
| `VITE_MULTIPLAYER_URL` | browser, build time | Room server address when it is not the page host on 2567 |
| `PORT`, `HOST`, `ALLOWED_ORIGIN` | room server | Listen address and comma-separated exact game origins for matchmaking and WebSockets |

On Render, set `ALLOWED_ORIGIN` to the browser game's origin, such as `http://localhost:5173` or your deployed site URL. The scheme, host and port must match the game's address. Add both origins separated by a comma when the current room server serves local and hosted builds. A seat reservation alone does not confirm the WebSocket opened.
| `WARD_API_URL`, `WARD_API_KEY`, `STUN_URLS` | room server | Optional backend bridge for room snapshots and TURN credentials, with STUN for direct ICE fallback |

With Supabase configured, apply `supabase/migrations/202612010001_player_checkpoints.sql` to the project first; it creates the checkpoint table, its row-level security policy and the two owner-scoped functions. Without it, sign-in works and cloud saves fail back to the local checkpoint.

Checkpoints are written first to the verified account's browser slot and then synced online. The account's local copy provides recovery if checkpoint sync is unavailable. Browser-wide legacy slots are retained separately.

Verification runners that sign in use `SUPABASE_TEST_EMAIL_A` and `SUPABASE_TEST_PASSWORD_A`. Multiplayer and `pnpm verify:supabase` also use the `B` credentials. Use dedicated existing test accounts with empty checkpoint slots for `pnpm verify:supabase`.

## Building

```bash
pnpm run build                               # full asset set
VITE_ASSET_POLICY=commercial pnpm run build  # substitutes or removes the five non-commercial models
pnpm run start                               # preview the build
```

**Build with `VITE_ASSET_POLICY=commercial` for any public, contest or commercial distribution.** That policy strips five non-commercial models from the output. All builds require a configured Supabase project and verified account for gameplay. [Asset licences](docs/ASSET_LICENSES.md)

`dist/` uses relative paths, so it serves from any subfolder, including a GitHub Pages project site or an itch.io upload.

## Inspector

After **Launch game**, `pnpm run dev` loads the [PlayCanvas Inspector](https://github.com/playcanvas/inspector), a debug panel for the hierarchy, assets, materials, textures, frame graph and physics. Press the backquote key (<kbd>&#96;</kbd>) to show or hide it, <kbd>F9</kbd> to pause and <kbd>F10</kbd> to step a frame. `src/main.ts` imports `src/inspector.ts` before creating the app in development; production builds omit it.

## Scripts

Run these with `pnpm run <script>`:

| Script      | Description                                                            |
| ----------- | ---------------------------------------------------------------------- |
| `dev`       | Start the Vite development server and open the app                     |
| `build`     | Build for production                                                   |
| `start`     | Preview the production build and open the app                          |
| `server`    | Start the authoritative Colyseus multiplayer hospital server           |
| `lint`      | Run ESLint                                                             |
| `fmt`       | Check formatting                                                       |
| `typecheck` | Run TypeScript checks                                                  |
| `test`      | Run gameplay, hospital authority, checkpoint, and scene-lifecycle tests |

Run `pnpm run build` to generate a deployable static site in `dist/`. Its paths are relative, so it runs from any folder, such as a GitHub Pages project site or an itch.io upload.

## Coding agents

`AGENTS.md` gives coding agents this project's rules and milestone. `CLAUDE.md` imports it for Claude Code. Every completed task must update `docs/TASKS.md` with changes, verification, limitations, and the next action so another contributor can continue immediately.

## Design and assets

- [Game design](docs/GAME_DESIGN.md) and [Episode 01 reference](docs/EPISODE_01.md) index the original design documents.
- `public/assets/` holds runtime models, audio, video, captions, and credits. See its [asset notes](public/assets/README.md).
- The foundation combines imported props and animated characters with project-created architecture/artwork and the starter's licensed Ammo runtime. The source library tracks originals, licenses, preparation, and hashes; it stays local and out of Git, so its pointers are not browsable from a clone. [Verification evidence](docs/evidence/README.md) carries a tracked subset of the browser-run artifacts. Story areas beyond the hospital, and public deployment, remain future work.

## Agent skills

This project includes [`@playcanvas/skills`](https://github.com/playcanvas/skills) under `.claude/skills/` and `.agents/skills/`, so Claude Code, Codex and Cursor pick up PlayCanvas-specific workflows automatically.

## Further reading

- [PlayCanvas Engine manual](https://developer.playcanvas.com/user-manual/engine/)
- [PlayCanvas examples](https://playcanvas.github.io/)
- [Vite documentation](https://vite.dev/)
- [TypeScript documentation](https://www.typescriptlang.org/docs/)

## Neighborhood exploration and GitHub

After leaving Tideline, supplied houses now line the nearby street and beach approach. Four additional restaurants have open, walkable interiors: Sunrise Bakehouse, Salt & Citrus, Harbor Noodles and Marigold Kitchen. Walk through their doors and back out without a loading transition; exploration does not require a purchase or alter quest progress. The original story still ends at the blackout.

The forest sign-in is dressed with more pumpkins, skeletons and cobwebs. Carried umbrellas use a held right-arm pose, finger anchor and a larger canopy so the walking character remains beneath it.

See [GitHub preparation](docs/GITHUB_PUSH.md) for tracked/ignored files, size/history review and staging/push commands. Keep `public/assets/` versioned: raw source archives and build/evidence folders are excluded instead. [LW-A005 handoff](docs/LW-A005-HANDOFF.md) describes the changes, licence audit, reproduction and limitations.

## Living beach continuation

[LW-S005](docs/LW-S005-HANDOFF.md) adds continuous stroller turns, shared waves/tide for swimmers and boats, two mounted horses, two quad bikes and two fast boats. These ambient rides use four CC0 prepared assets in both commercial and full builds. The beach remains 240 x 48 m with roughly 600 people; smooth target-device performance remains open. The warning and blackout play without Next/Skip, while the player controls running.
