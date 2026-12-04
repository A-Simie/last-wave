import { CameraFrame, Color, Entity, Quat, SSAOTYPE_LIGHTING, TONEMAP_ACES, Vec3 } from 'playcanvas';

import type { GameAssets } from '../core/AssetManager';
import type { HospitalAssets } from '../core/HospitalAssets';
import { PLAYER_POSE_HEIGHTS } from '../data/characterModels';
import { StreetEntryProgress } from '../episodes/episode-01/StreetEntryProgress';
import { ClueViewer } from '../episodes/episode-02/ClueViewer';
import {
    AUDIO_RECORDER,
    HOSPITAL_ITEMS,
    HOSPITAL_TARGETS,
    SERVICE_KEYCARD,
    clueDescription
} from '../episodes/episode-02/hospital';
import { HospitalAudio } from '../episodes/episode-02/HospitalAudio';
import { createFloorEvidence, floorRecordId } from '../episodes/episode-02/hospitalFloorEvidence';
import { HOSPITAL_FLOORS, floorPhoneClue, hospitalFloorNumber } from '../episodes/episode-02/hospitalFloors';
import { hospitalLampLevel } from '../episodes/episode-02/hospitalLighting';
import { HospitalPower } from '../episodes/episode-02/hospitalPower';
import { createPairedHospitalWard } from '../episodes/episode-02/PairedHospitalWard';
import {
    PAIR_EXPLORATION,
    PAIR_GATES,
    PAIR_MACHINES,
    PAIR_PROPS,
    PAIR_WALLS,
    ROLES,
    pairCanStand,
    pairClearSegment,
    stationPoint,
    wingOffset
} from '../episodes/episode-02/pairLayout';
import type { WardAction } from '../episodes/episode-02/pairLayout';
import { MapRouter, floorRects, routeDistance } from '../navigation/navigation';
import type { MapPoint, NavigationMapDefinition } from '../navigation/navigation';
import { HospitalPhone } from '../networking/HospitalPhone';
import type { HospitalSession } from '../networking/HospitalSession';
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
import { HospitalRadio } from '../ui/HospitalNetworkPanel';
import { HospitalPhonePanel } from '../ui/HospitalPhonePanel';
import { PuzzlePanel } from '../ui/PuzzlePanel';

import type { FoundationScene } from './FoundationScene';
import { applyInteriorLighting } from './interiorLighting';
import { ScreenProjection } from './ScreenProjection';

export const createPairedHospitalScene = (
    root: Entity,
    assets: GameAssets,
    hospitalAssets: HospitalAssets,
    session: HospitalSession
): FoundationScene => {
    if (!session.view) throw new Error('The paired ward has not assigned a patient.');
    const floorCount = session.view.floorCount;
    const role = session.view.self.role;
    const compact = matchMedia('(max-width: 600px), (pointer: coarse)').matches;
    const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
    let steady = motionPreference.matches;
    const motionChanged = () => {
        steady = motionPreference.matches;
    };
    motionPreference.addEventListener('change', motionChanged);
    root.once('destroy', () => motionPreference.removeEventListener('change', motionChanged));
    const player = new Entity('player');
    root.addChild(player);
    const start = session.view.self.position;
    player.setPosition(start[0], start[1], start[2]);
    addCharacterCollision(player);
    player.addComponent('rigidbody', { type: 'dynamic', mass: 70, angularFactor: Vec3.ZERO });
    const character = createAnimatedCharacter(assets.characters.friendA, 'friendA', 'character');
    player.addChild(character.root);
    character.root.setLocalPosition(0, -1 + PLAYER_POSE_HEIGHTS.idle, 0);
    const camera = createCamera(root, player.getPosition());
    camera.camera!.nearClip = 0.05;
    camera.camera!.farClip = 110;
    camera.camera!.clearColor = new Color(0.008, 0.018, 0.014);
    const { controller, isGrounded } = addPlayerController(player, camera, character.root);
    controller.speedGround = 20;
    controller.sprintMult = 4.5;
    controller.cameraDistance = 2.5;
    controller.cameraHeight = 0.6;
    const animation = character.root
        .addComponent('script')!
        .create(PlayerAnimation, { properties: { character, isGrounded } })!;
    const app = camera.camera!.system.app;
    const release = applyInteriorLighting(app, new Color(0.21, 0.245, 0.215));
    let frame: CameraFrame | null = null;
    root.once('destroy', () => {
        frame?.destroy();
        release();
    });
    if (!compact) {
        frame = new CameraFrame(app, camera.camera!);
        frame.rendering.toneMapping = TONEMAP_ACES;
        frame.ssao.type = SSAOTYPE_LIGHTING;
        frame.ssao.intensity = 0.65;
        frame.ssao.radius = 0.65;
        frame.bloom.intensity = 0.012;
        frame.vignette.intensity = 0.45;
        frame.update();
    }
    let activeFloor = session.view.self.floor;
    let world = new Entity(`hospital-floor-${hospitalFloorNumber(activeFloor, floorCount)}`);
    root.addChild(world);
    let { gates, exit, lamps, updateDisplays } = createPairedHospitalWard(
        world,
        app,
        hospitalAssets,
        role,
        compact,
        activeFloor,
        floorCount
    );
    const floorCurtain = document.createElement('div');
    floorCurtain.className = 'hospital-stair-transition';
    floorCurtain.hidden = true;
    floorCurtain.setAttribute('role', 'status');
    document.body.append(floorCurtain);
    root.once('destroy', () => floorCurtain.remove());
    let floorArrival = 0;

    const remote = createAnimatedCharacter(assets.characters.friendB, 'friendB', 'unknown-survivor');
    root.addChild(remote.root);
    remote.root.enabled = false;
    const quest = new QuestSystem({
        id: 'e2-patient-unknown',
        title: `Patient ${role}: five floors down to daylight`,
        order: 'any',
        objectives: [
            {
                id: 'wristband',
                text: 'Check your identity bracelet.',
                event: { type: 'interaction', targetId: HOSPITAL_TARGETS.bed }
            },
            ...HOSPITAL_FLOORS.slice(0, floorCount).map((floor, i) => ({
                id: `floor-${i}`,
                text: `Floor ${hospitalFloorNumber(i, floorCount)}: ${floor.title}. Exchange both authorizations.`,
                event: { type: 'interaction' as const, targetId: `floor-cleared-${i}` }
            })),
            {
                id: 'exit',
                text: 'Meet on the ground floor, sustain both contacts and leave together.',
                event: { type: 'interaction', targetId: HOSPITAL_TARGETS.exit }
            }
        ],
        completionMessage: 'Two strangers leave the hospital together.'
    });
    const allFloorEvidence = HOSPITAL_FLOORS.map((_, floor) => createFloorEvidence(role, floor, floorCount));
    let clues = allFloorEvidence[activeFloor];
    const otherRole = role === '017' ? '018' : '017';
    const receivedId = (kind: 'load-chart' | 'transfer-strip', floor = activeFloor) =>
        floorRecordId(floor, `hospital-partner-${kind}`);
    const inventory = new InventorySystem([
        ...HOSPITAL_ITEMS.filter((item) => item.kind !== 'clue'),
        ...allFloorEvidence.flat().map((clue) => ({
            id: clue.id,
            title: clue.title,
            kind: 'clue' as const,
            source: clue.found,
            description: clueDescription(clue)
        })),
        ...HOSPITAL_FLOORS.flatMap((_, floor) =>
            (['load-chart', 'transfer-strip'] as const).map((kind) => ({
                id: receivedId(kind, floor),
                title: `Floor ${hospitalFloorNumber(floor, floorCount)}: ${kind === 'load-chart' ? 'partner load chart' : 'partner authorization'}`,
                kind: 'quest' as const,
                source: `Floor ${hospitalFloorNumber(floor, floorCount)} phone`,
                description: floorPhoneClue(otherRole, floor, kind, floorCount)
            }))
        )
    ]);
    const entry = new StreetEntryProgress(inventory),
        power = new HospitalPower(),
        viewer = new ClueViewer(),
        dialogue = new DialogueSystem(),
        cutscene = new CutsceneSystem();
    const interactions = root.addComponent('script')!.create(InteractionSystem, { properties: { player } })!;
    let enabled = false,
        paused = false,
        puzzle = false,
        time = 0,
        hintCount = 0,
        intercom = 0;
    const emitMove = (active = enabled && !puzzle && floorArrival <= 0) => {
        const p = player.getPosition(),
            f = character.root.forward;
        session.move([p.x, p.y, p.z], Math.atan2(-f.x, f.z), active);
    };
    const puzzlePanel = new PuzzlePanel((open) => {
        puzzle = open;
        setPlayerControlsEnabled(controller, enabled && !open);
        interactions.setSuspended(!enabled || open);
        emitMove();
    });
    const phone = new HospitalPhone((type, data) => session.sendPhone(type, data));
    const phonePanel = new HospitalPhonePanel(phone, () => undefined);
    session.onPhone = (type, data) => phone.receive(type, data);
    const radio = new HospitalRadio(session, () => {
        hintCount++;
        const p = session.view!.self;
        if (!p.band) return 'Your number is attached to the bed. Check the wristband first.';
        if (!p.file && p.tags) return 'Use the toe-tag sequence to open the restricted file.';
        if (!p.file)
            return hintCount < 3
                ? 'The records cabinet has three digits. Someone left a note about toe tags in the procedure room.'
                : 'Order the toe-tag digits by one triangle, two triangles, then three. The room across the corridor holds them.';
        if (!p.chartReceived)
            return 'The chart in your file belongs to the other patient. Both of you must pick up your corridor phones and pass your load registers.';
        if (!p.fuses)
            return hintCount < 5
                ? 'Maintenance has a load chart. Isolate the ward lights; compare the fuse ratings.'
                : 'Read the fuse numbers from the smallest amp rating to the largest. Enter those three fuse numbers, not their ratings.';
        if (!p.recording) return 'Security is awake. Camera 04 holds your service authorization.';
        if (!p.releaseReceived)
            return 'Your transfer strip releases the opposite ward. Return to the phone, exchange both strips, and read the one your partner gives you.';
        if (!p.gate) return 'Use this floor?s isolation authorization station at the end of your corridor.';
        if (p.floor < session.view!.floorCount - 1)
            return 'Your stairwell is authorized. Make sure you have passed your partner their strip, then descend to the next floor.';
        return 'Follow the amber conduit to the ground floor. Meet the stranger, then each latch a different machine. Remain there together for six seconds.';
    });
    session.onCorrection = (p) => player.rigidbody!.teleport(...p);
    const sound = new HospitalAudio();
    const inspected = new Set<string>();
    let connected = session.connected;
    session.onExploration = (floor, id) => {
        if (floor !== activeFloor) return;
        const clue = allFloorEvidence[floor].find((c) => c.id === floorRecordId(floor, `hospital-exploration-${id}`));
        if (!clue) return;
        viewer.show(clue, inspected.has(clue.id));
        inspected.add(clue.id);
    };
    session.onRadio = (text) => {
        radio.say(text);
        sound.radio();
    };
    session.onReply = (action, text) => {
        radio.say(text);
        interactions.say(text);
        const p = session.view!.self;
        const clue =
            action === 'band' && p.band
                ? clues[0]
                : action === 'file' && p.file
                  ? clues[1]
                  : action === 'recording' && p.recording
                    ? clues[2]
                    : null;
        if (clue) {
            viewer.show(clue, inspected.has(clue.id));
            inspected.add(clue.id);
        }
    };
    const labels: Record<WardAction, string> = {
        band: 'Check your wristband',
        file: 'Unlock the restricted patient file',
        notice: 'Read the load chart',
        tags: 'Inspect the procedure-room toe tags',
        fuses: 'Balance the security fuses',
        recording: 'Review Camera 04',
        phone: 'Pick up the corridor phone',
        gate: 'Authorize this floor exit',
        stairs: 'Descend to the next hospital floor',
        machine: 'Latch your surge contact',
        exit: 'Leave together'
    };
    interactions.targets = (Object.keys(labels) as WardAction[]).map((action) => {
        const entity = new Entity(`station-${action}`);
        root.addChild(entity);
        entity.setPosition(...stationPoint(role, action, activeFloor));
        return {
            id: `paired-${action}`,
            label: labels[action],
            entity,
            radius: 2.6,
            isAvailable: () =>
                action === 'stairs'
                    ? !!session.view?.self.gate && activeFloor < session.view.floorCount - 1
                    : action === 'gate'
                      ? !session.view?.self.gate
                      : action === 'machine'
                        ? !!session.view?.self.gate &&
                          activeFloor === session.view.floorCount - 1 &&
                          !session.view.unlocked
                        : action === 'exit'
                          ? !session.view?.escaped
                          : true,
            action: {
                type: 'callback' as const,
                run: () => {
                    if (action === 'phone') {
                        if (!session.view?.self.file) {
                            emitMove(true);
                            session.act('phone');
                            return;
                        }
                        emitMove();
                        phonePanel.render(true);
                        return;
                    }
                    if (action === 'file' || action === 'fuses' || action === 'gate') {
                        puzzle = true;
                        if (document.pointerLockElement) document.exitPointerLock();
                        setPlayerControlsEnabled(controller, false);
                        interactions.setSuspended(true);
                        puzzlePanel.open(
                            action === 'file'
                                ? 'Restricted records'
                                : action === 'gate'
                                  ? 'Isolation authorization'
                                  : 'Security load balance',
                            action === 'file'
                                ? 'The cabinet label reads: “Toe tags. One triangle to three.” The procedure room is across the corridor.'
                                : action === 'gate'
                                  ? 'Enter the isolation sequence passed to you over the phone. The strip you found belongs to the other ward.'
                                  : 'WARD LIGHTS must remain isolated. Your partner holds your load chart. Exchange registers over the phone, then enter your fuse numbers in ascending amperage.',
                            (value) => {
                                emitMove(true);
                                session.act(action, value);
                            }
                        );
                    } else {
                        emitMove(true);
                        session.act(action);
                    }
                }
            }
        };
    });
    interactions.targets = [
        ...interactions.targets,
        ...PAIR_EXPLORATION.map((room) => {
            const entity = new Entity(`exploration-${room.id}`);
            root.addChild(entity);
            entity.setPosition(wingOffset(role) + room.x, 1.05, room.z);
            return {
                id: `exploration-${room.id}`,
                entity,
                label: `Inspect ${room.label.toLowerCase()}`,
                radius: 2.4,
                action: {
                    type: 'callback' as const,
                    run: () => {
                        emitMove(true);
                        session.explore(room.id);
                    }
                }
            };
        })
    ];
    const projection = new ScreenProjection(),
        anchor = new Vec3();
    let navKey = '',
        navTime = 0,
        route: MapPoint[] = [],
        definition: NavigationMapDefinition;
    let gateKey = '';
    let metPartner = false;
    let partnerPrevious: MapPoint | null = null;
    const remoteDestination = new Vec3(),
        remotePosition = new Vec3(),
        remoteRotation = new Quat(),
        desiredRotation = new Quat();
    const sync = () => {
        const view = session.view;
        if (!view) return;
        const p = view.self;
        if (connected !== session.connected) {
            connected = session.connected;
            if (connected) player.rigidbody!.teleport(p.position[0], p.position[1], p.position[2]);
            else puzzlePanel.close();
        }
        if (!connected) return;
        if (p.floor !== activeFloor) {
            floorArrival = 1.1;
            player.rigidbody!.teleport(p.position[0], p.position[1], p.position[2]);
            viewer.close();
            phone.hangup();
            const next = new Entity(`hospital-floor-${hospitalFloorNumber(p.floor, view.floorCount)}`);
            next.enabled = false;
            root.addChild(next);
            let built;
            try {
                built = createPairedHospitalWard(next, app, hospitalAssets, role, compact, p.floor, view.floorCount);
            } catch (error) {
                next.destroy();
                throw error;
            }
            world.destroy();
            world = next;
            activeFloor = p.floor;
            clues = allFloorEvidence[activeFloor];
            ({ gates, exit, lamps, updateDisplays } = built);
            world.enabled = true;
            player.rigidbody!.teleport(p.position[0], p.position[1], p.position[2]);
            for (const action of Object.keys(labels) as WardAction[])
                root.findByName(`station-${action}`)!.setPosition(...stationPoint(role, action, activeFloor));
            gateKey = '';
            navKey = '';
            floorArrival = 1.1;
            floorCurtain.textContent = `Floor ${hospitalFloorNumber(activeFloor, view.floorCount)}: ${HOSPITAL_FLOORS[activeFloor].title}`;
            floorCurtain.hidden = false;
            setPlayerControlsEnabled(controller, false);
        }
        for (let floor = 0; floor < p.floor; floor++) {
            for (const clue of allFloorEvidence[floor].slice(0, 3)) inventory.acquire(clue.id);
            inventory.acquire(receivedId('load-chart', floor));
            inventory.acquire(receivedId('transfer-strip', floor));
        }
        for (const key of p.explored) {
            const [floorText, roomId] = key.split(':');
            const floor = Number(floorText);
            if (Number.isInteger(floor) && floor >= 0 && floor <= p.floor)
                inventory.acquire(floorRecordId(floor, `hospital-exploration-${roomId}`));
        }
        for (let floor = 0; floor <= p.floor; floor++)
            if (floor < p.floor || p.gate) quest.handle({ type: 'interaction', targetId: `floor-cleared-${floor}` });
        if (view.revealed && !metPartner) {
            metPartner = true;
            radio.say(
                'You know the voice from the phone. The face is a stranger’s. Neither of you recognizes the other. The exit still needs both of you.'
            );
        }
        if (p.chartReceived) inventory.acquire(receivedId('load-chart'));
        if (p.releaseReceived) inventory.acquire(receivedId('transfer-strip'));
        for (const [flag, index, target] of [
            [p.band, 0, HOSPITAL_TARGETS.bed],
            [p.file, 1, HOSPITAL_TARGETS.file],
            [p.recording, 2, HOSPITAL_TARGETS.monitor]
        ] as const) {
            if (flag) {
                inventory.acquire(clues[index].id);
                quest.handle({ type: 'interaction', targetId: target });
            }
        }
        if (p.fuses) {
            power.flip('security');
            power.flip('door');
            quest.handle({ type: 'interaction', targetId: HOSPITAL_TARGETS.powerRestored });
        }
        if (p.recording) {
            inventory.acquire(SERVICE_KEYCARD.id);
            inventory.acquire(AUDIO_RECORDER.id);
        }
        if (view.escaped) quest.handle({ type: 'interaction', targetId: HOSPITAL_TARGETS.exit });
        for (const r of view.gates) {
            const gate = gates.get(r)!;
            if (gate.collision) {
                gate.removeComponent('rigidbody');
                gate.removeComponent('collision');
            }
            gate.enabled = false;
        }
        if (view.unlocked) {
            if (exit.collision) {
                exit.removeComponent('rigidbody');
                exit.removeComponent('collision');
            }
            exit.enabled = false;
        }
        const other = view.partner;
        remote.root.enabled = !!other;
        if (other) {
            remoteDestination.set(
                other.position[0],
                other.position[1] - 1 + PLAYER_POSE_HEIGHTS.idle,
                other.position[2]
            );
            desiredRotation.setFromEulerAngles(0, 180 - (other.heading * 180) / Math.PI, 0);
            if (!partnerPrevious) {
                remote.root.setPosition(remoteDestination);
                remote.root.setRotation(desiredRotation);
            }
            const next: MapPoint = [other.position[0], other.position[2]];
            remote.move(
                partnerPrevious ? Math.hypot(next[0] - partnerPrevious[0], next[1] - partnerPrevious[1]) * 10 : 0
            );
            partnerPrevious = next;
        } else partnerPrevious = null;
        const key = `${view.gates.join(',')}:${view.revealed}:${view.unlocked}`;
        if (key !== gateKey) {
            gateKey = key;
            navKey = '';
            const o = wingOffset(role);
            const visibleWalls = view.revealed
                ? PAIR_WALLS
                : PAIR_WALLS.filter((w) => w.position[0] >= o && w.position[0] <= o + 30);
            definition = {
                id: `hospital-pair-floor-${hospitalFloorNumber(activeFloor, view.floorCount)}`,
                bounds: { x: view.revealed ? [0, 96] : [o, o + 30], z: [-14, 28] },
                walls: floorRects([
                    ...PAIR_MACHINES,
                    ...visibleWalls,
                    ...PAIR_PROPS,
                    ...ROLES.filter((r) => !view.gates.includes(r)).map((r) => PAIR_GATES[r])
                ]),
                rooms: [
                    ...PAIR_EXPLORATION.map((room) => ({ label: room.label, x: o + room.x, z: room.z })),
                    { label: `PATIENT ${role}`, x: o + 5, z: 5 },
                    { label: 'RECORDS', x: o + 15, z: 5 },
                    { label: 'SECURITY', x: o + 24, z: 5 },
                    { label: 'PROCEDURE', x: o + 5, z: 22 },
                    { label: 'MORTUARY · SEALED', x: o + 15, z: 22 },
                    { label: 'MAINTENANCE', x: o + 24, z: 22 },
                    ...(activeFloor === view.floorCount - 1 && p.gate
                        ? [{ label: 'SURGE ROOM', x: 48, z: 16 }]
                        : [{ label: 'STAIRS', x: o + 20, z: -2 }])
                ]
            };
        }
    };
    session.onChange = sync;
    sync();
    root.once('destroy', () => {
        sound.destroy();
        phone.onChange = null;
        phonePanel.destroy();
        phone.destroy();
        radio.destroy();
        puzzlePanel.destroy();
        quest.destroy();
        inventory.destroy();
        entry.destroy();
        power.destroy();
        viewer.destroy();
        dialogue.destroy();
        cutscene.destroy();
        session.onChange = null;
        session.onReply = null;
        session.onRadio = null;
        session.onExploration = null;
        session.onCorrection = null;
        session.onPhone = null;
    });
    return {
        interactions,
        dialogue,
        quest,
        inventory,
        entry,
        cutscene,
        opening: null,
        beach: null,
        area: 'hospital',
        hospital: {
            power,
            viewer,
            online: true,
            audio: sound,
            phone,
            getClue: (id) => allFloorEvidence.flat().find((c) => c.id === id),
            get complete() {
                return !!session.view?.escaped;
            },
            getSnapshot: () => {
                throw new Error('Live investigations are retained by the ward server.');
            }
        },
        present: () => undefined,
        setControlsEnabled: (active, presentationPaused) => {
            enabled = active;
            paused = presentationPaused;
            sound.setPaused(paused || puzzle);
            setPlayerControlsEnabled(controller, active && !puzzle && floorArrival <= 0);
            animation.paused = !active || puzzle;
            character.anim.playing = active && !puzzle;
            remote.anim.playing = !paused;
            if (!active) emitMove(false);
        },
        update: (dt) => {
            if (floorArrival > 0 && !paused) {
                floorArrival = Math.max(0, floorArrival - dt);
                if (floorArrival === 0) {
                    floorCurtain.hidden = true;
                    setPlayerControlsEnabled(controller, enabled && !puzzle);
                }
            }
            emitMove();
            radio.render(session, paused || puzzle || !!viewer.state);
            if (paused || puzzle || dt <= 0) return;
            if (remote.root.enabled) {
                const blend = 1 - Math.exp(-dt * 14);
                remote.root.setPosition(remotePosition.lerp(remote.root.getPosition(), remoteDestination, blend));
                remote.root.setRotation(remoteRotation.slerp(remote.root.getRotation(), desiredRotation, blend));
            }
            time += dt;
            lamps.forEach((lamp, i) => {
                const level = hospitalLampLevel(time, i, steady);
                lamp.entity.light!.intensity = lamp.base * level;
                if (Math.abs(lamp.fixture.emissiveIntensity - 0.9 * level) > 0.018) {
                    lamp.fixture.emissiveIntensity = 0.9 * level;
                    lamp.fixture.update();
                }
            });
            updateDisplays(time, steady, !!session.view?.self.fuses);
            if (time > 14 + intercom * 38 && !viewer.state) {
                const lines = [
                    `INTERCOM: Floor ${hospitalFloorNumber(activeFloor, session.view!.floorCount)}. ${HOSPITAL_FLOORS[activeFloor].warning}`,
                    'INTERCOM: A heartbeat is not proof of identity.',
                    'RADIO STATIC: “…if you hear this, do not restore the ward lamps…”',
                    'INTERCOM: Contact between paired subjects is prohibited.',
                    'RADIO STATIC: “…two contacts. Not one. Do you understand?…”'
                ];
                radio.say(lines[intercom % lines.length]);
                intercom++;
            }
        },
        getNavigation: () => {
            const p = session.view!.self,
                v = session.view!;
            const action: WardAction = !p.band
                ? 'band'
                : !p.tags && !p.file
                  ? 'tags'
                  : !p.file
                    ? 'file'
                    : !p.chartReceived
                      ? 'phone'
                      : !p.notice && !p.fuses
                        ? 'notice'
                        : !p.fuses
                          ? 'fuses'
                          : !p.recording
                            ? 'recording'
                            : !p.releaseReceived
                              ? 'phone'
                              : !p.gate
                                ? 'gate'
                                : p.floor < v.floorCount - 1
                                  ? 'stairs'
                                  : !v.unlocked
                                    ? 'machine'
                                    : 'exit';
            const at = player.getPosition();
            if (action === 'tags' || action === 'file' || action === 'recording') {
                const f = character.root.forward;
                return {
                    label: `Floor ${hospitalFloorNumber(activeFloor, v.floorCount)}/${v.floorCount}: search the rooms for ${action === 'tags' ? 'procedure tags' : action === 'file' ? 'the restricted file' : 'the transfer recording'}`,
                    distance: 0,
                    map: {
                        definition,
                        player: [at.x, at.z] as MapPoint,
                        heading: Math.atan2(-f.x, f.z),
                        target: null,
                        route: []
                    }
                };
            }
            const target3 = stationPoint(role, action, activeFloor),
                target: MapPoint = [target3[0], target3[2]];
            if (v.escaped) {
                const f = character.root.forward;
                return {
                    label: 'South Ward · Escaped together',
                    distance: 0,
                    map: { definition, player: [at.x, at.z], heading: Math.atan2(-f.x, f.z), target: null, route: [] }
                };
            }
            if (p.gate && activeFloor === v.floorCount - 1 && definition.bounds.x[1] - definition.bounds.x[0] < 35)
                definition = { ...definition, bounds: { x: [0, 96], z: [-14, 28] } };
            const key = `${action}:${gateKey}:${Math.round(at.x)},${Math.round(at.z)}`;
            if (key !== navKey && performance.now() > navTime) {
                const router = new MapRouter(
                    definition,
                    0.5,
                    ([x, z]) => pairCanStand(x, z, v.gates, v.unlocked),
                    (a, b) => pairClearSegment([a[0], 0, a[1]], [b[0], 0, b[1]], v.gates, v.unlocked)
                );
                route = router.route([at.x, at.z], target, 1.8);
                navKey = key;
                navTime = performance.now() + 750;
            }
            const f = character.root.forward;
            return {
                label: `Floor ${hospitalFloorNumber(activeFloor, v.floorCount)}/${v.floorCount} - ${labels[action]}`,
                distance: routeDistance(route),
                map: { definition, player: [at.x, at.z], heading: Math.atan2(-f.x, f.z), target, route }
            };
        },
        getScreenAnchors: () => ({
            speaker: null,
            interaction: interactions.getTargetPosition(anchor) ? projection.project(camera.camera!, anchor) : null
        }),
        getSnapshot: () => {
            throw new Error('Online ward progress belongs to the active session.');
        }
    };
};
