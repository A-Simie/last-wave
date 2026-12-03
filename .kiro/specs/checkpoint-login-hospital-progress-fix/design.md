# Checkpoint Login Hospital Progress Fix Bugfix Design

## Overview

This fix adds automatic Episode One persistence at the two currently designated committed recovery boundaries, replaces the post-authentication Enter state with a single-flight loading state, and makes live hospital progress explicit, ordered, monotonic, and reconnect-safe. It does not add story areas, alter the save schemas, move live ward authority into the browser, or implement process-restart restoration.

The implementation will keep orchestration at existing ownership boundaries:

- `Game.ts` recognizes committed Episode One boundaries and orders local-first persistence.
- `SaveSystem.ts` remains the atomic version-5 local slot owner, and `OnlineAccount.ts` remains the optional owner-scoped cloud adapter.
- `ForestEntrance.ts` owns the entry attempt; `ForestLogin.ts` renders authentication, loading, failure, and retry states.
- `HospitalRun.ts` owns durable hospital progress and prerequisite decisions. `server/index.mjs` publishes authoritative views before success acknowledgements.
- `HospitalSession.ts` validates and orders room updates. `PairedHospitalScene.ts` renders the server-selected next step without inventing progress.

The two Episode One automatic boundaries in scope are:

1. `episode-01:beach-arrival`, after the validated beach scene has replaced the street scene.
2. `episode-01:after-blackout`, after `WaveProgress` reaches `complete`.

A future boundary must be declared and invoked explicitly. The fix will not poll or save every frame.

## Glossary

- **Bug_Condition (C)**: The union of a committed designated checkpoint lacking one automatic recoverable save, an authenticated entry attempt exposing a stale or duplicate entry action, or an accepted durable hospital step missing or regressing in a later authoritative decision or view.
- **Property (P)**: The required result for a buggy input: a valid local-first checkpoint, a single guarded loading attempt, or a monotonic authoritative hospital update with correct next-step guidance.
- **Preservation**: Existing behavior outside C that must remain unchanged, including Episode One save compatibility, raw local slots, manual checkpoint controls, account fallback, room authority, collision checks, five-floor ordering, and transient disconnect cleanup.
- **Designated_Checkpoint**: A stable story boundary explicitly registered for automatic persistence. This design registers beach arrival and after-blackout.
- **Boundary_Key**: The stable identifier used to deduplicate one automatic write for one committed scene occurrence.
- **Entry_Attempt**: The single promise covering optional login-scenery completion, main game asset preparation, foundation scene construction, and entrance teardown.
- **Durable_Hospital_Step**: Accepted story progress that must survive later room updates and an allowed reconnect: global wristband; per-floor tags, file, partner load chart, notice, fuses, Camera 04 record, partner transfer strip, authorization, descent history, optional room evidence; final unlock and escape.
- **Transient_Hospital_State**: Position samples, movement credit, active input, phone/voice presence, cooldowns, armed contacts, and incomplete surge charge.
- **Progress_Revision**: A server-owned monotonic number incremented once when durable room progress changes. Duplicate accepted actions and rejected actions do not increment it.
- **Current_Floor_Progress**: The per-floor record projected into the existing `self.tags`, `self.file`, `self.chartReceived`, and related client fields.
- **Completed_Floor_History**: Immutable copies of prior-floor durable records retained after descent.
- **Authoritative_View**: The role-scoped `ward` message produced by `HospitalRun.view` and accepted by `HospitalSession` after validation.
- **Local_First**: The browser-local slot is validated and written before optional account synchronization starts.

## Bug Details

### Current Code Path Trace

#### Episode One checkpoint path

1. `src/core/Game.ts:93-98` creates `SaveSystem`, the separate `HospitalSaveSystem`, and `OnlineAccount`.
2. Manual Episode One saving calls `saves.save(scene.getSnapshot())` in `Game.ts:398-461`. A successful local write may then call `OnlineAccount.saveCheckpoint(1, ...)`.
3. `src/systems/SaveSystem.ts:34-100` validates versions 1 through 5 in memory. `SaveSystem.save` at `SaveSystem.ts:117-128` validates a version-5 envelope before one `localStorage.setItem`; invalid snapshots and thrown storage writes do not replace the existing value.
4. `src/networking/OnlineAccount.ts:115-130` validates the episode/version pair and serializes cloud writes through its `writes` promise.
5. Beach entry builds a validated candidate with `createBeachArrivalSnapshot`, then activates it through rollback-safe `SceneManager.load` in `Game.ts:992-1000`. No persistence call follows that commit.
6. `WaveProgress` changes its checkpoint projection to `after-blackout` in `src/episodes/episode-01/WaveProgress.ts:28-31`, and reaches `complete` through `WaveProgress.ts:62-83`. `Game.bindScene` currently forwards wave changes only to rendering in `Game.ts:276-284`.
7. The only blackout write is the explicit `WaveEndPanel` Save callback in `Game.ts:843-866`. Therefore arrival and blackout can complete while the prior slot remains unchanged.

#### Authentication and entry path

1. `Game.ts:1131-1152` passes account restore/login/register callbacks, `loadGameAssets`, and `replaceScene` into `openForestEntrance`.
2. `ForestLogin.login` in `src/entry/ForestLogin.ts:217-276` accepts authentication, calls `setAccountState(true)`, and invokes `onEnter`.
3. `setAccountState` in `ForestLogin.ts:293-319` changes the submit control to `ENTER GAME` and enables it.
4. `ForestEntrance.beginEntry` in `src/entry/ForestEntrance.ts:45-69` sets its own `entering` guard, disables controls through `setEntering(true)`, waits for loading, prepares assets, enters the scene, and tears down the entrance.
5. The `finally` block in `ForestLogin.login` then clears `busy` and re-enables the submit control even though `ForestEntrance` may still be awaiting assets. `ForestLogin.setEntering` at `ForestLogin.ts:365-371` only disables existing buttons and changes feedback; it does not replace the form and Enter action with a dedicated loader.
6. The `ForestEntrance` boolean blocks most duplicate work, but two components can overwrite the visible busy state, and there is no explicit single promise representing one complete entry attempt.

#### Hospital progress path

1. `PairedHospitalScene` sends movement before calling `HospitalSession.act` from interaction targets in `src/scenes/PairedHospitalScene.ts:260-333`.
2. `HospitalSession.act` in `src/networking/HospitalSession.ts:206-211` flushes movement and sends an `action` message.
3. `server/index.mjs:37-44` calls `HospitalRun.action`, sends a `ward` view, sends a `reply`, and only then queues the external room snapshot.
4. `HospitalRun.action` in `server/HospitalRun.ts:152-252` mutates flat booleans. `band` is global in practice, while the descent assignment at `HospitalRun.ts:215-228` clears current-floor flags. Prior-floor detail is not retained as an explicit record.
5. `HospitalRun.view` at `HospitalRun.ts:358-383` publishes the current flat patient object but has no durable revision, completed-floor records, or server-selected next step.
6. `HospitalSession.waitForWard` in `HospitalSession.ts:104-184` validates only a small structural subset and immediately replaces `view`; replies are not correlated with a progress revision.
7. `PairedHospitalScene.sync` at `PairedHospitalScene.ts:350-437` reconstructs all prior-floor evidence from `p.floor`, while current guidance independently re-evaluates booleans in `PairedHospitalScene.ts:208-229` and `PairedHospitalScene.ts:584-610`.
8. Before opening the phone, `PairedHospitalScene.ts:297-303` checks only `self.file` and emits “Find your wristband and restricted file first.” `HospitalRun.action('phone')` at `HospitalRun.ts:191-195` uses the same combined wording. Neither path selects the actual earliest unmet step.
9. `sharePhoneEvidence` mutates the partner in `HospitalRun.ts:296-304`, but `server/index.mjs:95-103` broadcasts the clue text before publishing the updated ward view.
10. `server/index.mjs:165-188` keeps the same in-memory `Patient` during the two-minute Colyseus reconnect window and clears transient state through `HospitalRun.disconnect`. `server/WardApi.mjs` publishes snapshots for the sibling backend, but no code restores a new room process from those snapshots.

### Bug Condition

Let an input X be a checkpoint event, entry trigger, hospital command, authoritative update, or reconnect event. The bug set is:

`C = C_checkpoint ∪ C_entry ∪ C_hospital`

**Formal Specification:**

```text
FUNCTION isBugCondition(input)
  INPUT: input of type CheckpointEvent | EntryEvent | HospitalEvent
  OUTPUT: boolean

  IF input.kind = "checkpoint-committed" THEN
    RETURN input.boundary IS Designated_Checkpoint
       AND (input.automaticLocalWriteCount != 1
            OR NOT resumesAtBoundary(input.loadedCheckpoint, input.boundary))
  END IF

  IF input.kind = "entry-trigger" THEN
    RETURN input.hasValidSession
       AND input.entryAttemptInFlight
       AND (input.authControlsVisible
            OR input.enterActionVisibleOrActionable
            OR input.assetPreparationCount > 1
            OR input.sceneEntryCount > 1)
  END IF

  IF input.kind = "hospital-read-or-guidance" THEN
    RETURN input.stepWasAcceptedByColyseus
       AND (NOT input.authoritativeView.contains(input.acceptedDurablePrefix)
            OR input.authoritativeView.progressRevision < input.acceptedRevision
            OR input.guidanceStep != earliestUnmetAuthoritativeStep(input.authoritativeView)
            OR input.successAcknowledgedBeforeCurrentView)
  END IF

  RETURN false
END FUNCTION
```

### Examples

- A valid Tideline checkpoint exists. Beach admission reaches count 7, `createBeachArrivalSnapshot` succeeds, and the beach scene activates. Expected: the slot becomes a version-5 `beach-arrival` checkpoint at the safe spawn. Actual: the Tideline bytes remain until manual Save.
- The evacuation reaches `complete` and the player chooses Continue to Episode Two without pressing **Save blackout checkpoint**. Expected: a local `after-blackout` checkpoint already exists. Actual: recovery may remain before the wave or earlier.
- A successful sign-in starts a deliberately delayed asset load. Expected: authentication controls and Enter disappear and one accessible loading status remains. Actual: `ForestLogin.login` can re-enable the `ENTER GAME` submit button while loading is still active.
- Patient 017 checks the wristband and toe-tag triangles, then tries the corridor phone before unlocking the file. Expected: guidance points to the restricted file. Actual: the client and server can say to find the wristband again.
- A player completes a floor and descends. Expected: the authoritative view contains the exact completed-floor record plus a fresh current-floor record, with the global wristband still complete. Actual: flat flags are cleared and the client infers prior evidence only from the floor number.
- An out-of-range, blocked, stale, or wrong-code action is not in C. It must remain rejected with no progress.

## Expected Behavior

### Preservation Requirements

**Unchanged Behaviors:**

- Episode One remains `last-wave.checkpoint`, version 5. Versions 1 through 4 continue to migrate only in memory when read.
- Reading a local slot does not rewrite, normalize, delete, or replace its raw bytes. Episode Two remains in `last-wave.episode2.checkpoint`, version 1.
- Invalid snapshots, pre-commit transition failures, and storage exceptions leave the previous local bytes intact.
- Local save completes before optional `OnlineAccount` synchronization. A cloud failure leaves the local checkpoint usable.
- Browser configuration contains only the Supabase URL and publishable/anon key. No service-role secret enters Vite code or logs.
- Manual save, load, and delete remain available outside a live ward and continue to use their current episode-specific slots.
- Live ward save, load, and delete continue to refuse without changing browser or account slots.
- Colyseus remains the sole authority for live movement, floor progression, reciprocal phone exchanges, reunion, dual surge, and escape.
- Movement freshness, station distance, line-of-sight, floor order, and collision validation do not weaken.
- Episode Two still streams one floor, starts on physical floor 5, descends to ground floor 1, separates the wings until reunion, requires both phone exchanges and both surge contacts, and escapes together.
- Disconnect still clears phone/voice presence, movement activity, armed contacts, and incomplete surge. A completed unlock remains durable.
- Stored room snapshots remain observational persistence and do not imply automatic room restoration after server restart.
- Authentication failure still blocks production entry. The development-only local preview exception remains isolated from account synchronization.

**Scope:**

Inputs outside the three bug-condition branches must keep their observed behavior. This includes non-designated story updates, manual checkpoint operations, authenticated sign-out, failed authentication, rejected hospital actions, movement and collision traffic, transient phone/voice lifecycle, and offline Episode Two saves.

### Expected Result Predicate

```text
FUNCTION expectedBehavior(input, result)
  INPUT: input of type CheckpointEvent | EntryEvent | HospitalEvent
  INPUT: result of the fixed operation
  OUTPUT: boolean

  IF input.kind = "checkpoint-committed" THEN
    RETURN result.localWrite.status = "ready"
       AND result.localWrite.count = 1
       AND resumesAtBoundary(result.localWrite.checkpoint, input.boundary)
       AND (NOT result.cloudAttempted OR result.localWrite.completedBeforeCloud)
  END IF

  IF input.kind = "entry-trigger" THEN
    RETURN result.loadingStatus.visibleAndAccessible
       AND NOT result.authControlsVisible
       AND NOT result.enterActionVisibleOrActionable
       AND result.assetPreparationCount <= 1
       AND result.sceneEntryCount <= 1
       AND (result.succeeded
            OR (result.retryActionCount = 1
                AND result.validSessionRetained
                AND result.checkpointBytesUnchanged))
  END IF

  IF input.kind = "hospital-read-or-guidance" THEN
    RETURN result.view.progressRevision >= input.acceptedRevision
       AND result.view.contains(input.acceptedDurablePrefix)
       AND result.guidanceStep = earliestUnmetAuthoritativeStep(result.view)
       AND result.previousDurableStepsWereNotRemoved
  END IF

  RETURN true
END FUNCTION
```

## Hypothesized Root Cause

1. **Checkpoint persistence is connected only to manual UI actions**
   - Beach arrival already has a validated transactional scene commit, but `Game.ts` does not call the persistence owner afterward.
   - Wave changes call `renderWave` only. The explicit WaveEndPanel Save callback is the sole blackout write.
   - There is no boundary key or per-scene deduplication state for automatic writes.

2. **Authentication and entry use competing busy-state owners**
   - `ForestLogin.login` owns `busy` for authentication, while `ForestEntrance.beginEntry` owns `entering` for loading.
   - Successful authentication invokes entry before `login` reaches `finally`; that `finally` then clears `busy` and enables the newly rendered Enter button.
   - `setEntering` disables existing controls but does not render a distinct loading or retry state.

3. **Hospital durable state is represented as a mutable current-floor projection**
   - Global, per-floor, and transient fields share one flat `Patient` object.
   - Descent clears current-floor booleans rather than switching to a fresh floor record while retaining prior records.
   - The client reconstructs prior evidence from the floor number, so the authoritative view cannot prove the exact accepted history.

4. **Guidance and acknowledgement ordering are duplicated across layers**
   - Client radio, client navigation, client phone precheck, and server phone reply each choose prerequisites separately.
   - Generic phone wording combines wristband and file even when the wristband is already authoritative.
   - Room action handling publishes the external snapshot after replying, phone evidence text is broadcast before the updated view, and replies have no revision correlation.

## Correctness Properties

Property 1: Bug Condition - Automatic Checkpoints, Guarded Entry, and Monotonic Hospital Progress

_For any_ input where `isBugCondition` returns true, the fixed system SHALL satisfy `expectedBehavior`: each committed designated boundary produces exactly one valid local-first checkpoint at that boundary; each authenticated entry interval exposes only one accessible loading state and invokes preparation and scene entry at most once; and each accepted hospital step appears in a current revision before success is acknowledged, remains present across later views and permitted reconnects, and causes guidance to select the earliest unmet authoritative step.

**Validates: Requirements 2.1, 2.2, 2.3, 2.4, 2.5, 2.6**

Property 2: Preservation - Save Compatibility, Failure Atomicity, and Live Ward Authority

_For any_ input where `isBugCondition` returns false, the fixed system SHALL produce the same externally observable result as the original system, preserving version-5 Episode One reads and raw slots, the separate Episode Two slot, local-first optional account persistence, manual controls, production authentication rules, Colyseus authority, movement and collision rejection, five-floor streaming and story order, transient disconnect cleanup, and the absence of automatic process-restart restoration.

**Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9**

## Fix Implementation

### Data-Flow Ownership

| Data or event | Owner | Consumers | Contract after the fix |
| --- | --- | --- | --- |
| Stable Episode One snapshot | `FoundationState.ts`, live `FoundationScene` | `Game.ts` | Snapshot is validated before boundary commit; no persistence side effect lives in rendering code. |
| Automatic boundary decision and local-first ordering | `Game.ts` | `SaveSystem`, `OnlineAccount`, existing feedback UI | One explicit call per committed boundary; local result decides whether cloud sync may start. |
| Raw local Episode One bytes | `SaveSystem.ts` | Checkpoint UI and load flow | Existing key, version, validation, migration, and single-write behavior remain unchanged. |
| Account checkpoint | `OnlineAccount.ts` and Supabase RLS/RPC | `Game.ts` | Optional, owner-scoped, serialized, and never a prerequisite for local recovery. |
| Authentication presentation | `ForestLogin.ts` | Player | One rendered phase at a time: sign-in/register, authenticating, entering, entry failure/retry. |
| Entry attempt | `ForestEntrance.ts` | `ForestLogin`, `Game.ts` asset and scene callbacks | One promise per attempt; it is installed before any await and retired only after terminal success or failure. |
| Durable live hospital progress | `HospitalRun.ts` | Room views, prerequisite checks, phone exchange, guidance | Monotonic global wristband plus per-floor records and completed history. |
| Transient live state | `HospitalRun.ts` | Movement, phone presence, surge | May clear on disconnect or floor change without altering durable records. |
| Message ordering and external snapshot queue | `server/index.mjs`, `WardApi.mjs` | Both room clients, sibling backend | Mutate, queue persistence if changed, publish current view, then acknowledge. Backend failure cannot roll back the live room. |
| Accepted authoritative client view | `HospitalSession.ts` | `PairedHospitalScene`, phone UI | Structurally validated and non-regressing by `progressRevision`; success callbacks wait for their revision. |
| Hospital rendering, casebook, navigation text | `PairedHospitalScene.ts` | Player | Derived from the accepted view and server-selected `nextStep`; it never grants progress. |

### Changes Required

#### 1. Automatic Episode One checkpoints

**File:** `src/core/Game.ts`

Add one private-in-scope persistence function used by automatic and existing manual flows. It will:

1. Accept a `Boundary_Key`, a validated `FoundationSnapshot`, and a feedback target.
2. Deduplicate by scene occurrence and boundary key. A successful local automatic write marks the key complete; an invalid or unavailable write remains retryable through existing manual controls.
3. Call `saves.save(snapshot)` synchronously before any account operation.
4. Call `onlineAccount.saveCheckpoint(1, result.save)` only when the local result is `ready` and the account is signed in.
5. Treat cloud failure as a sync warning, not a local failure.
6. Never call `saves.load`, normalize an existing raw slot, or touch the Episode Two slot as part of automatic persistence.

Hook it at two post-commit points:

- After `SceneManager.load` and `bindScene` successfully activate the validated `createBeachArrivalSnapshot` candidate. Save the exact committed candidate under `episode-01:beach-arrival`.
- In the wave state callback when the phase first becomes `complete`. Capture `scene.getSnapshot()`, whose wave checkpoint is `after-blackout`, and complete the synchronous local write before calling `renderWave`, so continuation controls are not offered before the attempt finishes.

The existing WaveEndPanel Save button remains as an explicit retry/replacement action. Success feedback may become “Blackout checkpoint saved automatically”; failure feedback must say that the previous checkpoint remains intact and identify the existing retry path. Beach-arrival failure uses a non-modal interaction/status message after the new scene is usable.

No save occurs at `loading`, during the transition candidate build, during wave movement, on replay construction, or while loading an existing checkpoint.

#### 2. Guarded post-authentication loader

**Files:**

- `src/entry/ForestLogin.ts`
- `src/entry/ForestEntrance.ts`
- `src/entry/forest.css`
- `src/core/Game.ts`

Replace the overlapping `busy`/`entering` rendering behavior with an explicit entry phase. The DOM will contain a dedicated status region with `role="status"`, `aria-live="polite"`, and a visible loading indicator. While entering:

- Hide or remove from interaction the credential fields, account action, session Enter action, and all duplicate entry controls.
- Set the root to `aria-busy="true"`.
- Show one “Opening your story…” status.
- Ignore mouse, touch/click, keyboard submit, account-ready callbacks, and repeated activation as entry triggers.

`ForestEntrance.beginEntry` will store one `entryAttempt` promise before the first await. Every trigger returns that same in-flight promise or does nothing. Main game asset preparation in `Game.ts` will use a cached in-flight promise, matching the existing hospital asset pattern, so retries do not overlap preparation.

On success, scene entry and entrance destruction happen once. On failure:

- Clear the attempt only after all failure state has been rendered.
- Retain the signed-in `OnlineAccount` session.
- Leave both checkpoint slots untouched.
- Render exactly one entry retry action plus the existing non-entry sign-out action.
- A retry creates one new attempt. Authentication is not repeated unless the user signs out.

Authentication failure remains in the sign-in/register phase and never shows an entry retry. Production without a session cannot call entry. The unconfigured development preview follows the same single-flight loader but does not gain account or cloud behavior.

#### 3. Monotonic authoritative hospital progress

**File:** `server/HospitalRun.ts`

Separate durable floor records from transient patient state. The durable shape will be equivalent to:

```text
PatientProgress
  wristband: boolean
  floors: FloorProgress[floorCount]

FloorProgress
  floor: integer
  tags: boolean
  file: boolean
  notice: boolean
  chartReceived: boolean
  fuses: boolean
  recording: boolean
  releaseReceived: boolean
  gate: boolean
  exploredRoomIds: unique string[]
```

`Patient.floor` remains the current zero-based stage. Prior `FloorProgress` entries are never reset. Descent changes `Patient.floor` to the next record, resets only transient fields, and leaves the global wristband and all prior records untouched. `HospitalRun.view` keeps the existing current-floor convenience fields for client presentation and adds immutable completed/current floor records, `progressRevision`, and a server-selected `nextStep`.

Use one mutation helper for durable changes. It will:

- Apply only `false -> true`, append a previously absent evidence ID, advance one floor, complete unlock, or complete escape.
- Increment `progressRevision` exactly once when the durable state changes.
- Return a structured result containing `accepted`, `changed`, `text`, and `progressRevision`.
- Return the current revision without mutation for a duplicate accepted action.
- Leave all durable data and the revision unchanged for rejected actions.

The canonical current-floor prerequisite order is:

1. Global wristband.
2. Current-floor toe-tag triangle evidence.
3. Current-floor restricted file.
4. Reciprocal partner load chart at both physical phones.
5. Load notice and fuse balance.
6. Camera 04 transfer record.
7. Reciprocal partner transfer strip at both physical phones.
8. Floor authorization, then descent when not on ground floor.
9. Ground-floor reunion, dual surge unlock, and shared escape.

The server will require tags before accepting the file code. Phone availability remains dependent on the server-accepted file and physical receiver validation. Phone prerequisite replies use `nextStep`, so a player with a wristband and tags is directed to the restricted file and never back to the wristband. Reciprocal phone writes update the recipient’s current floor record idempotently. Repeating a share cannot remove evidence or increment progress again.

Optional room evidence remains append-only and floor-keyed. Cooldowns, current phone presence, movement credit, active input, armed contacts, and incomplete surge are not moved into durable progress.

#### 4. Publish current state before success feedback

**File:** `server/index.mjs`

For action, exploration, and phone-share messages, use this order:

```text
result := mutate authoritative HospitalRun
IF result.changed THEN queue external snapshot publication
publish current ward and phone views to affected clients
send success reply or evidence message carrying result.progressRevision
```

Rejected actions return recovery text without a revision change. Duplicate accepted actions return the current revision and do not republish a different durable state. The room’s existing backend publication revision remains separate from `HospitalRun.progressRevision`; the snapshot stays version 1 because the sibling backend accepts additive participant fields and does not restore rooms.

`WardApi` failure remains non-fatal. It may log that diagnostic persistence is unavailable, but the in-memory room continues and acknowledgements reflect the authoritative in-memory state.

#### 5. Validate and consume ordered room views

**Files:**

- `src/networking/HospitalSession.ts`
- `src/scenes/PairedHospitalScene.ts`

`HospitalSession` will validate the full durable projection: floor bounds, boolean fields, unique evidence, completed-floor order, current-floor consistency, prerequisite invariants, and a non-negative integer `progressRevision`. It will:

- Ignore callbacks from retired rooms as it does now.
- Reject an incompatible view and suspend interaction with a reconnect/reload message.
- Never replace the accepted view with a lower progress revision from the same room.
- Continue to accept equal-revision movement/partner-position updates.
- Queue a success reply until a view at or above the reply revision has been accepted.
- Clear pending replies, movement samples, and phone state on disconnect.

`PairedHospitalScene` will stop choosing prerequisites from an independent boolean chain. It will map authoritative `nextStep` to navigation targets and hint wording. The local phone interaction will check server-published phone availability; when unavailable it will request the authoritative `phone` reply rather than emit the combined wristband/file message.

Casebook and quest synchronization will consume explicit floor records instead of treating every floor below `self.floor` as implicit evidence. Existing `InventorySystem.acquire` and `QuestSystem.handle` remain idempotent presentation projections; they do not become authority.

### Failure Handling

| Failure | Required result |
| --- | --- |
| Beach candidate or scene build fails before commit | No automatic write; old scene and checkpoint remain recoverable. |
| Post-commit snapshot validation fails | No local write; previous bytes remain; player sees retry guidance. |
| Local storage is blocked or full | Previous bytes remain; cloud sync does not start; manual retry remains available. |
| Optional account sync fails | Local checkpoint remains loadable; show a sync warning without rolling back. |
| Authentication fails | Restore sign-in/register controls; do not enter gameplay. |
| Entry asset or scene construction fails | Keep valid session, unchanged checkpoints, and exactly one entry retry action. |
| Hospital prerequisite, movement, collision, freshness, or code validation fails | No durable mutation or revision increment; return the specific rejection. |
| Duplicate durable hospital action | Return current state/revision; do not duplicate evidence or reorder progress. |
| Malformed or regressing ward view | Do not apply it; suspend affected interactions and expose reconnect/reload recovery. |
| Backend room-snapshot publication fails | Live in-memory room remains authoritative and playable; no restart-restoration claim. |
| Connection drops | Clear transient phone/movement/surge state; retain durable records for the existing two-minute reconnect window. |
| Reconnect window expires or room process ends | Do not load browser/account checkpoints into the live room and do not restore from the backend snapshot; a new room starts a new run. |

### Compatibility and Scope Limits

- Do not change `SAVE_VERSION`, `SAVE_STORAGE_KEY`, `HOSPITAL_SAVE_VERSION`, or `HOSPITAL_SAVE_STORAGE_KEY`.
- Do not rewrite existing raw slots while reading or validating them.
- Do not route live hospital progression through `HospitalSaveSystem`, `OnlineAccount`, or Supabase.
- Do not add dependencies. Deterministic generated tests will use `node:test` and local seeded generators.
- Do not weaken `pairClearSegment`, `pairCanStand`, movement credit, station distance, freshness, or floor-order checks.
- Do not construct more than the active hospital floor.
- Do not add outdoor scenes, new puzzle branches, automatic server-restart restoration, deployment claims, or WAN/physical-device claims.

## Testing Strategy

### Validation Approach

Testing has two phases. First, add focused tests that expose the current failures on unfixed code. Then implement the changes and run fix checking plus preservation checking. Source analysis and runtime evidence must be reported separately.

### Exploratory Bug Condition Checking

**Goal:** Surface counterexamples before implementation and confirm or revise the root-cause hypotheses.

**Test Plan:** Add focused tests or browser harnesses without weakening assertions to make the unfixed behavior pass.

**Test Cases:**

1. **Beach Arrival Without Manual Save:** Start with known Tideline bytes, commit beach arrival, never open Save/Load, and assert the loaded slot is `beach-arrival`. This fails because no write occurs.
2. **Blackout Without Save Button:** Reach wave `complete`, choose no manual save, and assert a version-5 `after-blackout` slot exists before Continue is actionable. This fails because only the Save callback writes.
3. **Delayed Authenticated Entry:** Resolve authentication while asset preparation is held by a deferred promise. Assert the Enter action is absent and trigger counts remain one. This exposes the `login.finally`/`setEntering` race.
4. **Wristband, Tags, Phone:** Accept band and tags, then request phone guidance before the file. Assert the response names the restricted file and excludes wristband. This fails against the combined current wording.
5. **Partial Floor Reconnect:** Accept generated prefixes, reconnect, and compare explicit floor records and revision. This exposes the missing history/revision contract even where current flat booleans happen to survive.

**Expected Counterexamples:**

- The local slot still contains the prior boundary.
- `ENTER GAME` becomes enabled while entry loading is unresolved.
- Phone guidance repeats an already completed wristband step.
- Authoritative views cannot represent exact prior-floor records or correlate replies with a durable revision.

### Fix Checking

**Goal:** Verify P for every generated input where C holds.

**Pseudocode:**

```text
FOR ALL input WHERE isBugCondition(input) DO
  result := fixedSystem(input)
  ASSERT expectedBehavior(input, result)
END FOR
```

Checkpoint generators cover every declared boundary, storage result, account state, and repeated callback. Entry generators cover trigger order and asynchronous completion order. Hospital generators cover both roles, five floors, every valid durable prefix, duplicates, rejected actions, room updates, and reconnect points.

### Preservation Checking

**Goal:** Verify behavior outside C remains unchanged.

**Pseudocode:**

```text
FOR ALL input WHERE NOT isBugCondition(input) DO
  baseline := observeOriginalSystem(input)
  result := observeFixedSystem(input)
  ASSERT externallyEquivalent(result, baseline)
END FOR
```

The equivalence comparison includes raw local bytes, save validation status, manual control results, account request ordering, rejected hospital state/replies, collision and movement outcomes, transient disconnect cleanup, active-floor count, and story/floor ordering.

### Unit Tests

- Extend `tests/save.test.mjs` with boundary snapshots, failed-write byte preservation, and version 1-5 read-without-rewrite coverage.
- Add a focused checkpoint orchestration test with fake local and cloud writers to assert one automatic local write, local-before-cloud ordering, deduplication, and cloud-failure fallback.
- Add a focused forest entry-state test using deferred promises to assert phase precedence, one in-flight attempt, one retry after failure, and session/checkpoint preservation.
- Extend `tests/online-account.test.mjs` to retain serialized owner-scoped Episode One writes under repeated automatic/manual calls.
- Extend `tests/hospital-pair.test.mjs` for band -> tags -> file -> phone ordering, precise guidance, all five floor records, duplicate no-ops, rejected-action immutability, and transient disconnect cleanup.
- Add focused `HospitalSession` view-validation tests for malformed records, lower revisions, equal-revision movement updates, and reply deferral until the required revision.
- Retain all movement, doorway, line-of-sight, phone proximity, dual-surge, save migration, and raw-slot regression tests.

### Property-Based Tests

Use deterministic seeded generators with the existing test stack; do not add a property-testing dependency.

- Generate designated boundary event streams with duplicate callbacks. Assert each committed occurrence produces one valid local checkpoint and no pre-commit event writes.
- Generate authentication, submit, callback, retry, failure, and success interleavings. Assert at most one preparation and scene entry per active attempt.
- Generate valid and invalid hospital command sequences for both roles over five floors. Assert durable sets and `progressRevision` are monotonic, duplicates are idempotent, and rejected commands leave state identical.
- Generate every valid hospital prefix and reconnect after it. Assert global wristband, exact floor records, optional evidence, completed history, current floor, unlock, and escape survive; transient fields reset.
- Generate non-bug save envelopes and raw slot contents. Compare fixed and baseline validation results and exact stored bytes.

### Integration Tests

- Extend `scripts/verify-forest.mjs` or add one isolated focused harness to hold asset loading open after successful fake authentication. Capture that the form and Enter action are replaced by one accessible loader, repeated click/submit does not duplicate work, failure yields one retry, and checkpoints remain byte-identical.
- Run a muted isolated browser from a valid pre-arrival checkpoint through beach entry. Inspect `last-wave.checkpoint` without opening Save/Load, reload it, and verify the safe beach-arrival area and position.
- Run a muted isolated browser through escape/blackout without pressing Save. Verify the automatic slot is `after-blackout` before Continue, then load it into the ending recovery state.
- Extend `scripts/verify-hospital-multiplayer.mjs` to use two real Colyseus clients. At generated prefixes, assert precise next-step guidance, reciprocal phone evidence, duplicate idempotency, revision ordering, completed-floor history, and reconnect retention through physical floors 5, 4, 3, 2, and 1.
- Extend the isolated two-browser game acceptance in `scripts/verify-kiro-ui.mjs` where practical to exercise real scene prompts, native Shift movement, streamed floor replacement, phone text fallback, ground-floor reunion, dual surge, and shared escape. Keep movement and collision checks enabled.
- Use `scripts/verify-hospital-phone.mjs` only when phone-media code changes. It remains local synthetic-microphone evidence, not WAN TURN or physical-device proof.

### Build and Evidence Gates

After the later task-creation phase, implementation must be executed through `.kiro build` for `checkpoint-login-hospital-progress-fix`; this design phase does not authorize code edits.

For each implementation task:

1. Run the focused test files while developing.
2. Run the mandated repository workflow exactly:

   ```text
   node scripts/kiro-workflow.mjs verify
   ```

3. Run the production build:

   ```text
   pnpm run build
   ```

4. Start any required Vite and Colyseus servers manually on isolated ports. Do not stop an existing user server.
5. Run the muted browser and two-client scripts against those isolated ports. Close only the browser and servers created for the task.
6. Record exact commands, pass/fail results, and material limits in `.kiro/specs/hospital-coop/tasks.md` or link the evidence from `docs/TASKS.md`. Update `docs/AGENT_CONTEXT.md`, and update `docs/ARCHITECTURE.md` only if the implemented ownership or wire contract changes.

Browser evidence must distinguish automated DOM/runtime assertions from source analysis. Two protocol clients do not prove graphical rendering, synthetic microphones do not prove physical devices or WAN voice, and backend snapshots do not prove room restart recovery.
