# Last Wave

<img alt="Last Wave — An Autumn Mystery" src="public/assets/last-wave-logo.svg" width="360">

**Last Wave is a 3D browser game about getting to know a stranger by playing together.**

Built solo for **Kiroween 2026**, the story begins with a quiet afternoon at the coast. After the blackout, the game pairs two players and places them in opposite wings of a haunted hospital. They trade clues through corridor phones and meet face to face on the ground floor, after they’ve learned how to work together.

**[Play Last Wave](https://last-wave-ecru.vercel.app/)** · **[Trace a feature through Kiro](.kiro/README.md#trace-the-ward-phone-feature)** · [Read the code](#read-the-code) · [Verification](docs/TASKS.md)

| The day the ocean disappeared | A voice through the static |
| --- | --- |
| ![The evacuation warning at the seafront](docs/evidence/beach-automatic-warning.png) | ![Two players exchanging evidence through in-game ward phones](docs/evidence/hospital-phone-chart-exchange.png) |

## What makes Last Wave different

A multiplayer lobby puts strangers in the same room. I wanted the game they played together to help them get to know each other. In Last Wave, you might start with **“I found your load chart.”** As you work through the hospital, you learn how your partner explains a clue, asks for help, or checks that you’re ready to take the next step.

- **Meet through play.** Episode Two starts a public search automatically. Two players join one room and wake up in separate wings, each with a different part of the investigation.
- **Each clue belongs to someone else.** The file you recover contains your partner’s load chart. Their chart unlocks your next step. On every floor, evidence has to cross the ward through the game’s phones.
- **Communication is part of the setting.** Both players walk to a handset. They can trade clues and type through the receiver, or enable live voice. The evidence button works with the microphone off.
- **Meet the person on the other end of the line.** The partner you’ve been solving puzzles with finally steps into view on Floor 1. Both players have to hold their contacts for six uninterrupted seconds to release the exit.

## Two complete episodes

| Episode | What you play |
| --- | --- |
| **01 · The day the ocean disappeared** | Cross the forest bridge and sign in at the dungeon board. Meet your friend at Tideline café, explore Seafront Avenue, and visit the beach. The water retreats after three discoveries. Evacuate inland, lose sight of your friend, and reach the blackout. |
| **02 · A voice through the static** | Pair with another player and wake on Floor 5 as patient 017 or 018. Search each wing, exchange load charts and transfer authorizations, and descend to Floor 1. Meet your partner and escape together. |

[Story, gameplay, and controls](docs/GAME_DESIGN.md)

## Try the co-op demo

1. Sign in and play through the Episode One blackout. Choose **Continue to Episode 2** to open the matchmaking lobby.
2. For a coordinated demo, have another player enter the lobby in a separate browser session. The ward opens after the room confirms the pair.
3. Check your wristband, use the procedure-room tags to open the restricted file, and pick up the corridor phone. With both receivers open, each player selects **Pass load chart**.
4. Watch the other player receive new evidence in their Casebook. Balance the fuses, review Camera 04, and exchange transfer strips to unlock each wing’s stairs. Repeat the floor investigation until the ground-floor reunion.

**Desktop controls** · WASD or arrows to move · Hold Shift to run · Space to jump · E to interact · J for Casebook · M for map · P for checkpoints. Touch movement and interaction are also supported.

The game was played online with a second player who received clues through the deployed ward. The repository also records a two-client walkthrough across all five floors and a synthetic-microphone WebRTC check with audio in both directions. [Gameplay captures and test scope](docs/evidence/README.md)

## Read the code

### A clue is a server-accepted action

A receiver validates the player’s position, line of access to the phone, and current floor. The room also checks that the sender found the file or recording. It then records the clue on the **recipient’s** state.

```ts
sharePhoneEvidence(id: string, kind: PhoneEvidenceKind, now: number) {
    const p = this.patients.get(id),
        otherId = this.phonePeer(id, now);
    if (!p || !otherId || (kind === 'load-chart' ? !p.file : !p.recording)) return null;
    const other = this.patients.get(otherId)!;
    if (kind === 'load-chart') other.chartReceived = true;
    else other.releaseReceived = true;
    return { from: p.role, text: floorPhoneClue(p.role, p.floor, kind, this.floorCount), kind };
}
```

The fuse action requires that receipt even when the digits are correct. The test suite exercises both players, stalled receivers, floor transitions, and the dual-contact hold. [Room authority](server/HospitalRun.ts) · [Co-op tests](tests/hospital-pair.test.mjs)

### One floor at a time

When the server advances a player, the client stages the next floor in a disabled PlayCanvas entity, builds it, then swaps out the old floor. The player, session, and collected evidence carry across the transition. The floor layout also supplies station locations and collision data to the room server. [Floor transition](src/scenes/PairedHospitalScene.ts) · [Shared layout](src/episodes/episode-02/pairLayout.ts)

| Technology | Role |
| --- | --- |
| **PlayCanvas, TypeScript, Vite** | 3D scenes, third-person controller, physics, game logic, and browser build |
| **Colyseus** | Public matchmaking, two-seat rooms, movement authority, puzzles, evidence, and reconnect |
| **WebRTC** | Optional ward-phone audio. Colyseus carries signaling, text, and evidence |
| **Supabase Auth and PostgreSQL** | Verified sign-in and account-owned episode checkpoints through row-level security |
| **NestJS, PostgreSQL, coturn** | Server-to-server room archive and optional short-lived TURN credentials |
| **Kiro** | Requirements-first specs, steering, bugfix plans, and verification hooks |

[Architecture and ownership](docs/ARCHITECTURE.md) · [Backend repository](https://github.com/A-Simie/last-wave-backend)

## How I used Kiro

Episode One came together scene by scene. Episode Two put the same project under a requirements-first workflow. The relationship between two players became something I could specify once and verify at the UI, room, and test boundaries.

Start with the ward phone. The spec makes the clue exchange a requirement for descent. The design gives Colyseus ownership of each receipt. The implementation and tests show why entering the right fuse digits alone cannot replace the partner’s action. [Spec → implementation → verification](.kiro/README.md#trace-the-ward-phone-feature)

| Kiro feature | How it shaped Last Wave |
| --- | --- |
| **Specs** | Defined automatic pairing, reciprocal clues, handset proximity, and the final shared hold before expanding the ward. Each design decision has implementation tasks and acceptance criteria. [Hospital spec](.kiro/specs/hospital-coop/requirements.md) · [Design](.kiro/specs/hospital-coop/design.md) · [Tasks](.kiro/specs/hospital-coop/tasks.md) |
| **Steering** | Keeps the product consistent across sessions. Two players start at Floor 5, the server owns progression, the browser streams one floor, and prepared assets retain their licenses. [Steering files](.kiro/steering) |
| **Hooks** | Session and task hooks load context. The post-task hook runs typecheck, ESLint, and tests. File-save hooks run relevant checks and the asset hook prompts for attribution. [Hook configuration](.kiro/hooks) |
| **Bugfix specs** | Capture observed failures and the behavior a fix has to preserve. The recovery spec ties reconnect, station prompts, and blackout autosave to targeted checks. [Ward recovery spec](.kiro/specs/hosted-ward-recovery) |

[Kiro workflow](.kiro/README.md) · [Run verification](docs/TASKS.md#run-verification)

## Run locally

Use Node **22.23.4+** and pnpm. Copy [`.env.example`](.env.example) to `.env`, apply the [player-checkpoint migration](supabase/migrations/202612010001_player_checkpoints.sql) to your Supabase project, and set the project URL and publishable or anon key. Local and hosted entry both use Supabase Auth.

```sh
pnpm install
pnpm server
```

In another terminal, run `pnpm dev` and open the local URL Vite prints. Run `node scripts/kiro-workflow.mjs verify` for the project checks. Backend setup, hosted configuration, and the commercial build are in [Deployment](docs/DEPLOYMENT.md).

[Documentation index](docs/README.md) · [Asset licenses](docs/ASSET_LICENSES.md) · [In-game credits](public/assets/credits.html) · [MIT license](LICENSE)
