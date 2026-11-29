import { Entity, Vec3 } from 'playcanvas';

import type { GameAssets } from '../core/AssetManager';
import { PLAYER_POSE_HEIGHTS } from '../data/characterModels';
import { selectGuideDialogue } from '../data/dialogues';
import { GUIDE_INTERACTION, NPC_POSITION, PLAYER_SPAWN, SIGNAL_BOX } from '../data/foundation';
import { SIGNAL_BOX_NOTE } from '../data/items';
import { SIGNAL_CHECK_QUEST } from '../data/quests';
import { BEACH_QUEST } from '../episodes/episode-01/beach';
import { createBeachArrival } from '../episodes/episode-01/BeachArrival';
import { createCafeSurroundings } from '../episodes/episode-01/CafeSurroundings';
import { BEACH_PASSES } from '../episodes/episode-01/entry';
import { BEACH_ARRIVAL_GROUND } from '../episodes/episode-01/entryLayout';
import { OPENING_CUTSCENE, STARTER_BAG } from '../episodes/episode-01/opening';
import { createOpeningPrototype } from '../episodes/episode-01/OpeningPrototype';
import { createStreetEntry } from '../episodes/episode-01/StreetEntry';
import { StreetEntryProgress } from '../episodes/episode-01/StreetEntryProgress';
import { createStreetLife } from '../episodes/episode-01/StreetLife';
import { createStreetRestaurants } from '../episodes/episode-01/StreetRestaurants';
import { WAVE_PLAYER_MARK } from '../episodes/episode-01/waveLayout';
import type { HospitalRuntime } from '../episodes/episode-02/HospitalRuntime';
import { routeDistance } from '../navigation/navigation';
import type { MapPoint, NavigationHint } from '../navigation/navigation';
import { BEACH_MAP, STREET_MAP, createOutdoorRouter } from '../navigation/sceneMaps';
import { createAnimatedCharacter } from '../player/AnimatedCharacter';
import { createCamera } from '../player/CameraController';
import { addCharacterCollision } from '../player/CharacterModel';
import { ControlPractice } from '../player/ControlPractice';
import { PlayerAnimation } from '../player/PlayerAnimation';
import { addPlayerController, setPlayerControlsEnabled } from '../player/PlayerController';
import { CutsceneSystem } from '../systems/CutsceneSystem';
import type { CutsceneState } from '../systems/CutsceneSystem';
import { DialogueSystem } from '../systems/DialogueSystem';
import { InteractionSystem } from '../systems/InteractionSystem';
import { InventorySystem } from '../systems/InventorySystem';
import { QuestSystem } from '../systems/QuestSystem';

import { FOUNDATION_SCENE_ID, isFoundationSnapshot } from './FoundationState';
import type { FoundationSnapshot } from './FoundationState';
import { createMaterial as material, createStaticBox } from './primitives';
import { ScreenProjection } from './ScreenProjection';
import type { ScreenPoint } from './ScreenProjection';

export type { NavigationHint, NavigationMapDefinition } from '../navigation/navigation';

export type FoundationScene = {
    interactions: InteractionSystem;
    dialogue: DialogueSystem;
    quest: QuestSystem;
    inventory: InventorySystem;
    area: FoundationSnapshot['area'] | 'hospital';
    /** Episode 2 South Ward runtime; null in every Episode 1 area. */
    hospital: HospitalRuntime | null;
    opening: ReturnType<typeof createOpeningPrototype> | null;
    beach: ReturnType<typeof createBeachArrival> | null;
    entry: StreetEntryProgress;
    cutscene: CutsceneSystem;
    present: (state: CutsceneState | null, steady: boolean) => void;
    update: (dt: number) => void;
    getNavigation: () => NavigationHint | null;
    setControlsEnabled: (enabled: boolean, presentationPaused: boolean) => void;
    getSnapshot: () => FoundationSnapshot;
    getScreenAnchors: () => { speaker: ScreenPoint | null; interaction: ScreenPoint | null };
};

export const createFoundationScene = (
    root: Entity,
    assets: GameAssets,
    snapshot?: FoundationSnapshot
): FoundationScene => {
    if (snapshot && !isFoundationSnapshot(snapshot)) throw new Error('Invalid foundation checkpoint.');
    const area = snapshot?.area ?? 'tideline';

    const player = new Entity('player');
    root.addChild(player);
    player.setPosition(...(snapshot?.playerPosition ?? PLAYER_SPAWN));
    addCharacterCollision(player);
    player.addComponent('rigidbody', { type: 'dynamic', mass: 70, angularFactor: Vec3.ZERO });
    const character = createAnimatedCharacter(assets.characters.friendA, 'friendA', 'character');
    const model = character.root;
    model.setLocalPosition(0, -1 + PLAYER_POSE_HEIGHTS.idle, 0);
    player.addChild(model);

    const camera = createCamera(root, player.getPosition());
    const { controller, isGrounded } = addPlayerController(player, camera, model);
    const animation = model.addComponent('script')!.create(PlayerAnimation, { properties: { character, isGrounded } })!;

    const light = new Entity('sun');
    light.addComponent('light', {
        type: 'directional',
        intensity: area === 'beach-arrival' ? 1.7 : 2.5,
        castShadows: true,
        shadowDistance: 35,
        shadowResolution: 1024,
        shadowBias: 0.2,
        normalOffsetBias: 0.05
    });
    light.setEulerAngles(45, 30, 0);
    root.addChild(light);

    const dialogue = new DialogueSystem();
    const cutscene = new CutsceneSystem();
    const quest = new QuestSystem(SIGNAL_CHECK_QUEST);
    const beachQuest = new QuestSystem(BEACH_QUEST);
    const inventory = new InventorySystem([SIGNAL_BOX_NOTE, STARTER_BAG, BEACH_PASSES]);
    const entry = new StreetEntryProgress(inventory, snapshot?.entry);
    dialogue.onChoice = (selection) => {
        quest.handle({ type: 'dialogue-choice', ...selection });
        entry.choose(selection);
        if (area === 'beach-arrival') beachQuest.handle({ type: 'dialogue-choice', ...selection });
    };
    root.once('destroy', () => {
        dialogue.destroy();
        quest.destroy();
        beachQuest.destroy();
        inventory.destroy();
        entry.destroy();
        cutscene.destroy();
    });
    if (
        snapshot &&
        (!quest.restore(snapshot.quest) ||
            !inventory.restore(snapshot.inventory) ||
            !beachQuest.restore(snapshot.beach))
    ) {
        throw new Error('The foundation checkpoint could not be restored.');
    }
    const interactions = root.addComponent('script')!.create(InteractionSystem, {
        properties: {
            player,
            onInteract: (targetId) => {
                quest.handle({ type: 'interaction', targetId });
                if (targetId === SIGNAL_BOX.name) inventory.acquire(SIGNAL_BOX_NOTE.id);
            }
        } satisfies Partial<InteractionSystem>
    })!;
    let opening: FoundationScene['opening'] = null;
    let street: ReturnType<typeof createStreetLife> | null = null;
    let streetEntry: ReturnType<typeof createStreetEntry> | null = null;
    let beach: FoundationScene['beach'] = null;
    if (area === 'tideline') {
        const materials = {
            pants: material('pants', 0.18, 0.29, 0.52),
            signal: material('signal-box', 0.95, 0.62, 0.1)
        };
        root.once('destroy', () => Object.values(materials).forEach((entry) => entry.destroy()));
        const signalBox = createStaticBox(root, SIGNAL_BOX, materials.signal);
        const panel = new Entity('signal-panel');
        panel.setLocalPosition(0, 0.1, 0.46);
        panel.setLocalScale(0.65, 0.45, 0.03);
        panel.addComponent('render', { type: 'box', material: materials.pants });
        signalBox.addChild(panel);
        const npc = new Entity('npc-guide');
        root.addChild(npc);
        npc.setPosition(...NPC_POSITION);
        addCharacterCollision(npc);
        npc.addComponent('rigidbody', { type: 'static' });
        const guide = createAnimatedCharacter(assets.characters.friendB, 'friendB', 'guide-character');
        npc.addChild(guide.root);
        guide.root.setLocalPosition(0, -1, 0);
        interactions.targets = [
            {
                id: SIGNAL_BOX.name,
                label: SIGNAL_BOX.label,
                entity: signalBox,
                radius: SIGNAL_BOX.radius,
                action: { type: 'message', message: SIGNAL_BOX.message }
            },
            {
                id: npc.name,
                label: GUIDE_INTERACTION.label,
                entity: npc,
                radius: GUIDE_INTERACTION.radius,
                action: {
                    type: 'callback',
                    run: () => {
                        dialogue.open(selectGuideDialogue(quest.state));
                    }
                }
            }
        ];
        const surroundings = createCafeSurroundings(root, interactions.app, assets.models);
        createStreetRestaurants(surroundings, interactions.app, assets.cafe);
        street = createStreetLife(interactions.app, surroundings, assets, player);
        opening = createOpeningPrototype(
            root,
            player,
            model,
            camera,
            interactions,
            dialogue,
            inventory,
            assets,
            cutscene,
            entry,
            snapshot?.opening
        );
        streetEntry = createStreetEntry(
            root,
            assets,
            player,
            character,
            opening.companion,
            street,
            interactions,
            dialogue,
            cutscene,
            entry,
            !!snapshot
        );
    } else {
        beach = createBeachArrival(
            root,
            interactions.app,
            assets,
            player,
            interactions,
            dialogue,
            beachQuest,
            character,
            cutscene,
            snapshot?.wave ?? 'before-wave'
        );
    }
    cutscene.onFinished = (id) => {
        opening?.finishCutscene(id);
        entry.finishCutscene(id);
        beach?.wave.progress.finishCutscene(id);
    };
    const practice = player.script!.create(ControlPractice, {
        properties: { camera, onPractised: (control) => entry.practise(control) } satisfies Partial<ControlPractice>
    })!;
    const projection = new ScreenProjection();
    const anchor = new Vec3();
    const activeCamera = () =>
        beach?.wave.camera.camera?.enabled
            ? beach.wave.camera.camera
            : streetEntry?.camera.camera?.enabled
              ? streetEntry.camera.camera
              : (opening?.activeCamera ?? camera.camera!);

    const mapDefinition = area === 'beach-arrival' ? BEACH_MAP : STREET_MAP;
    const router = createOutdoorRouter(area === 'beach-arrival');
    let route: MapPoint[] = [];
    let routeKey = '';
    let routeTime = 0;
    return {
        interactions,
        dialogue,
        quest,
        inventory,
        opening,
        beach,
        hospital: null,
        area,
        entry,
        cutscene,
        present: (state, steady) => {
            opening?.present(state?.cutsceneId === OPENING_CUTSCENE.id ? state : null, steady);
            streetEntry?.present(state, steady);
            beach?.wave.present(state, steady);
            camera.camera!.enabled =
                !beach?.wave.camera.camera?.enabled &&
                !streetEntry?.camera.camera?.enabled &&
                (!opening || opening.activeCamera === camera.camera);
        },
        update: (dt) => {
            opening?.update(dt);
            streetEntry?.update();
            beach?.update(dt);
        },
        getNavigation: () => {
            const hint = beach?.wave.progress.running
                ? beach.wave.getNavigation(camera)
                : (beach?.getNavigation() ?? streetEntry?.getNavigation() ?? null);
            const p = player.getPosition();
            const target = hint && 'target' in hint ? (hint.target as MapPoint) : null;
            const key = `${hint?.label}:${target?.join(',')}:${Math.round(p.x / 2)},${Math.round(p.z / 2)}`;
            if (key !== routeKey && performance.now() > routeTime) {
                route = target ? router.route([p.x, p.z], target, 1.8) : [];
                routeKey = key;
                routeTime = performance.now() + 700;
            }
            const forward = model.forward;
            return {
                label: hint?.label ?? (beach ? 'Seafront Beach · Explore' : 'Tideline & Seafront Avenue'),
                distance: routeDistance(route),
                map: {
                    definition: mapDefinition,
                    player: [p.x, p.z],
                    heading: Math.atan2(-forward.x, forward.z),
                    target,
                    route,
                    blocked: target && !route.length ? 'Destination known · find a clear approach' : undefined
                }
            };
        },
        getScreenAnchors: () => ({
            speaker:
                cutscene.state &&
                (cutscene.state.cutsceneId === OPENING_CUTSCENE.id
                    ? opening?.getSpeakerPosition(anchor)
                    : streetEntry?.getSpeakerPosition(cutscene.state.beat.speaker, anchor))
                    ? projection.project(activeCamera(), anchor)
                    : null,
            interaction: interactions.getTargetPosition(anchor) ? projection.project(activeCamera(), anchor) : null
        }),
        setControlsEnabled: (enabled, presentationPaused) => {
            setPlayerControlsEnabled(controller, enabled);
            animation.paused = !enabled;
            character.anim.playing = enabled;
            opening?.setControlsEnabled(enabled);
            beach?.setControlsEnabled(enabled, presentationPaused);
            streetEntry?.setControlsEnabled(enabled);
            if (street)
                street.paused =
                    !enabled && !opening?.waitingToStart && cutscene.state?.cutsceneId !== OPENING_CUTSCENE.id;
            const lesson = entry.lesson?.id;
            practice.setMode(enabled && (lesson === 'move' || lesson === 'look') ? lesson : null);
        },
        getSnapshot: () => {
            const position = player.getPosition();
            return {
                sceneId: FOUNDATION_SCENE_ID,
                area,
                playerPosition:
                    beach &&
                    (!beach.wave.calm ||
                        position.z < BEACH_ARRIVAL_GROUND.position[2] - BEACH_ARRIVAL_GROUND.size[2] / 2 + 0.4)
                        ? [...WAVE_PLAYER_MARK]
                        : [position.x, position.y, position.z],
                quest: quest.snapshot,
                inventory: inventory.snapshot,
                opening: opening?.quest.snapshot ?? snapshot!.opening,
                entry: entry.quest.snapshot,
                beach: beachQuest.snapshot,
                wave: beach?.wave.progress.checkpoint ?? 'before-wave'
            };
        }
    };
};
