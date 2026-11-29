import { CameraFrame, Color, Entity, SSAOTYPE_LIGHTING, TONEMAP_ACES, Vec3 } from 'playcanvas';

import type { GameAssets } from '../core/AssetManager';
import type { HospitalAssets } from '../core/HospitalAssets';
import { PLAYER_POSE_HEIGHTS } from '../data/characterModels';
import { StreetEntryProgress } from '../episodes/episode-01/StreetEntryProgress';
import { ClueViewer } from '../episodes/episode-02/ClueViewer';
import { HOSPITAL_ITEMS, HOSPITAL_QUEST } from '../episodes/episode-02/hospital';
import type { ClueDefinition } from '../episodes/episode-02/hospital';
import type { HospitalAudio } from '../episodes/episode-02/HospitalAudio';
import {
    HOSPITAL_MAP,
    HOSPITAL_STATIONS,
    SERVICE_DOOR,
    isHospitalPosition
} from '../episodes/episode-02/hospitalLayout';
import { HospitalPower } from '../episodes/episode-02/hospitalPower';
import { copyHospitalSnapshot, isHospitalSnapshot } from '../episodes/episode-02/HospitalState';
import type { HospitalSnapshot } from '../episodes/episode-02/HospitalState';
import { createHospitalWard } from '../episodes/episode-02/HospitalWard';
import type { MapPoint } from '../navigation/navigation';
import { floorRects, MapRouter, routeDistance } from '../navigation/navigation';
import type { HospitalPhone } from '../networking/HospitalPhone';
import { createAnimatedCharacter } from '../player/AnimatedCharacter';
import { createCamera } from '../player/CameraController';
import { addCharacterCollision } from '../player/CharacterModel';
import { PlayerAnimation } from '../player/PlayerAnimation';
import { addPlayerController, setPlayerControlsEnabled } from '../player/PlayerController';
import { CutsceneSystem } from '../systems/CutsceneSystem';
import { DialogueSystem } from '../systems/DialogueSystem';
import { InteractionSystem } from '../systems/InteractionSystem';
import { InventorySystem } from '../systems/InventorySystem';
import { QuestSystem } from '../systems/QuestSystem';

import type { FoundationScene } from './FoundationScene';
import { applyInteriorLighting } from './interiorLighting';
import { ScreenProjection } from './ScreenProjection';

/** What Game.ts needs from the Episode 2 South Ward beyond the shared scene surface. */
export type HospitalRuntime = {
    readonly online?: boolean;
    getClue?: (id: string) => ClueDefinition | undefined;
    audio?: HospitalAudio;
    phone?: HospitalPhone;
    power: HospitalPower;
    viewer: ClueViewer;
    /** True once the service exit has been used. */
    readonly complete: boolean;
    /** Checkpoint for the Episode 2 slot (the Episode 1 slot is never touched). */
    getSnapshot: () => HospitalSnapshot;
};

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const compactDevice = () => window.matchMedia('(max-width: 600px), (pointer: coarse)').matches;

export const createHospitalScene = (
    root: Entity,
    assets: GameAssets,
    hospitalAssets: HospitalAssets,
    snapshot: HospitalSnapshot
): FoundationScene => {
    if (!isHospitalSnapshot(snapshot)) throw new Error('Invalid Episode 2 checkpoint.');
    const compact = compactDevice();
    const steady = reducedMotion();

    // Interior mood: a low cool ambient and no outdoor fog (restored when the last hospital scene is destroyed).
    let releaseLighting: (() => void) | null = null;

    const player = new Entity('player');
    root.addChild(player);
    player.setPosition(...snapshot.playerPosition);
    addCharacterCollision(player);
    player.addComponent('rigidbody', { type: 'dynamic', mass: 70, angularFactor: Vec3.ZERO });
    const character = createAnimatedCharacter(assets.characters.friendA, 'friendA', 'character');
    const model = character.root;
    model.setLocalPosition(0, -1 + PLAYER_POSE_HEIGHTS.idle, 0);
    player.addChild(model);

    const camera = createCamera(root, player.getPosition());
    camera.camera!.clearColor = new Color(0.012, 0.016, 0.014);
    camera.camera!.nearClip = 0.05;
    camera.camera!.farClip = 60;
    camera.camera!.toneMapping = TONEMAP_ACES;
    const { controller, isGrounded } = addPlayerController(player, camera, model);
    const animation = model.addComponent('script')!.create(PlayerAnimation, { properties: { character, isGrounded } })!;

    const app = camera.camera!.system.app;
    releaseLighting = applyInteriorLighting(app, new Color(0.082, 0.087, 0.075));
    // HDR grading, SSAO for contact shadows and a light bloom on the fixtures. Phones keep the plain pipeline.
    let frame: CameraFrame | null = null;
    if (!compact) {
        frame = new CameraFrame(app, camera.camera!);
        frame.rendering.toneMapping = TONEMAP_ACES;
        frame.ssao.type = SSAOTYPE_LIGHTING;
        frame.ssao.intensity = 0.72;
        frame.ssao.radius = 1.15;
        frame.bloom.intensity = 0.008;
        frame.vignette.intensity = 0.68;
        frame.update();
    }
    root.once('destroy', () => {
        frame?.destroy();
        releaseLighting?.();
        releaseLighting = null;
    });

    const dialogue = new DialogueSystem();
    const cutscene = new CutsceneSystem();
    const quest = new QuestSystem(HOSPITAL_QUEST);
    const inventory = new InventorySystem(HOSPITAL_ITEMS);
    const entry = new StreetEntryProgress(inventory);
    const power = new HospitalPower(snapshot.power);
    const viewer = new ClueViewer();
    root.once('destroy', () => {
        dialogue.destroy();
        cutscene.destroy();
        quest.destroy();
        inventory.destroy();
        entry.destroy();
        power.destroy();
        viewer.destroy();
    });
    if (!quest.restore(snapshot.quest) || !inventory.restore(snapshot.inventory)) {
        throw new Error('The Episode 2 checkpoint could not be restored.');
    }

    const interactions = root.addComponent('script')!.create(InteractionSystem, { properties: { player } })!;
    const ward = createHospitalWard({
        app,
        root,
        assets: hospitalAssets,
        interactions,
        quest,
        inventory,
        power,
        showClue: (clue, revisit) => viewer.show(clue, revisit),
        compact,
        steady
    });
    power.onChange = () => ward.syncPower();

    let lastSafe: [number, number, number] = [...snapshot.playerPosition];
    let completeSince = 0;
    const projection = new ScreenProjection();
    const anchor = new Vec3();
    const definition = { ...HOSPITAL_MAP, id: 'hospital' };
    const router = new MapRouter(
        { ...definition, walls: [...definition.walls, ...floorRects([SERVICE_DOOR])] },
        0.25,
        ([x, z]) => isHospitalPosition([x, 1.05, z])
    );
    let route: MapPoint[] = [],
        routeKey = '',
        routeTime = 0;

    const runtime: HospitalRuntime = {
        power,
        viewer,
        get complete() {
            return completeSince > 1.6;
        },
        getSnapshot: () =>
            copyHospitalSnapshot({
                sceneId: 'hospital',
                area: 'south-ward',
                playerPosition: lastSafe,
                quest: quest.snapshot,
                inventory: inventory.snapshot,
                power: power.snapshot
            })
    };

    return {
        interactions,
        dialogue,
        quest,
        inventory,
        opening: null,
        beach: null,
        hospital: runtime,
        area: 'hospital',
        entry,
        cutscene,
        present: () => undefined,
        update: (dt) => {
            ward.update(dt);
            const position = player.getPosition();
            if (isGrounded() && isHospitalPosition([position.x, position.y, position.z]))
                lastSafe = [position.x, position.y, position.z];
            if (quest.state.status === 'completed') completeSince += dt;
        },
        getNavigation: () => {
            const next = HOSPITAL_QUEST.objectives.find(({ id }) =>
                quest.state.remainingObjectives.some((o) => o.id === id)
            );
            const station = next ? HOSPITAL_STATIONS[next.id] : null;
            const position = player.getPosition();
            const target: MapPoint | null = station ? [station.position[0], station.position[2]] : null;
            const key = `${next?.id}:${Math.round(position.x)},${Math.round(position.z)}`;
            if (key !== routeKey && performance.now() > routeTime) {
                route = target ? router.route([position.x, position.z], target, 2.1) : [];
                routeKey = key;
                routeTime = performance.now() + 500;
            }
            const f = model.forward;
            return {
                label: station?.label ?? 'South Ward · Investigation complete',
                distance: routeDistance(route),
                map: {
                    definition,
                    player: [position.x, position.z],
                    heading: Math.atan2(-f.x, f.z),
                    target,
                    route
                }
            };
        },
        getScreenAnchors: () => ({
            speaker: null,
            interaction: interactions.getTargetPosition(anchor) ? projection.project(camera.camera!, anchor) : null
        }),
        setControlsEnabled: (enabled) => {
            setPlayerControlsEnabled(controller, enabled);
            animation.paused = !enabled;
            character.anim.playing = enabled;
        },
        getSnapshot: () => {
            throw new Error('The South Ward saves through the Episode 2 checkpoint slot.');
        }
    };
};
