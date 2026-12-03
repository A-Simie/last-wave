import type { KeyboardEvent } from 'playcanvas';
import {
    AnimComponentSystem,
    AppBase,
    AppOptions,
    BatchManager,
    CameraComponentSystem,
    CollisionComponentSystem,
    Color,
    ContainerHandler,
    EVENT_KEYDOWN,
    FILLMODE_FILL_WINDOW,
    FOG_LINEAR,
    KEY_E,
    KEY_J,
    KEY_M,
    KEY_P,
    Keyboard,
    LightComponentSystem,
    RenderComponentSystem,
    RESOLUTION_AUTO,
    RigidBodyComponentSystem,
    ScriptComponentSystem,
    TextureHandler,
    createGraphicsDevice
} from 'playcanvas';

import { openForestEntrance } from '../entry/ForestEntrance';
import type { EntryLesson } from '../episodes/episode-01/entry';
import { WAVE_AUTOSTART_DELAY, WAVE_WARNING, warningBeatDuration } from '../episodes/episode-01/wave';
import { WAVE_PLAYER_MARK } from '../episodes/episode-01/waveLayout';
import { HOSPITAL_CLUES } from '../episodes/episode-02/hospital';
import { HospitalSaveSystem, validateHospitalSave } from '../episodes/episode-02/HospitalState';
import { HospitalSession } from '../networking/HospitalSession';
import { OnlineAccount } from '../networking/OnlineAccount';
import { createFoundationScene } from '../scenes/FoundationScene';
import type { FoundationScene } from '../scenes/FoundationScene';
import type { FoundationSnapshot } from '../scenes/FoundationState';
import { createBeachArrivalSnapshot } from '../scenes/FoundationState';
import { createPairedHospitalScene } from '../scenes/PairedHospitalScene';
import { accountCheckpointStorage } from '../systems/accountCheckpointStorage';
import { createEpisodeOneCheckpointWriter } from '../systems/EpisodeOneCheckpoint';
import { SaveSystem, validateSaveState } from '../systems/SaveSystem';
import { CheckpointPanel } from '../ui/CheckpointPanel';
import { CluePanel } from '../ui/CluePanel';
import { CutscenePanel } from '../ui/CutscenePanel';
import { DialoguePanel } from '../ui/DialoguePanel';
import { GameHud } from '../ui/GameHud';
import { HospitalNetworkPanel } from '../ui/HospitalNetworkPanel';
import { JournalPanel } from '../ui/JournalPanel';
import { MapPanel } from '../ui/MapPanel';
import { installModalFamily } from '../ui/modalFamily';
import { SliceEndPanel } from '../ui/SliceEndPanel';
import { TransitionPanel } from '../ui/TransitionPanel';
import { TutorialPanel } from '../ui/TutorialPanel';
import { WaveEndPanel } from '../ui/WaveEndPanel';

import { loadForestCharacters, loadGameAssets, loadPhysics } from './AssetManager';
import type { GameAssets } from './AssetManager';
import { loadHospitalAssets } from './HospitalAssets';
import type { HospitalAssets } from './HospitalAssets';
import { SceneManager } from './SceneManager';

export const createGame = async (canvas: HTMLCanvasElement): Promise<AppBase> => {
    await loadPhysics();

    const device = await createGraphicsDevice(canvas);
    const options = new AppOptions();
    options.graphicsDevice = device;
    options.batchManager = BatchManager;
    options.keyboard = new Keyboard(window);
    options.componentSystems = [
        RenderComponentSystem,
        CameraComponentSystem,
        LightComponentSystem,
        ScriptComponentSystem,
        AnimComponentSystem,
        CollisionComponentSystem,
        RigidBodyComponentSystem
    ];
    options.resourceHandlers = [TextureHandler, ContainerHandler];

    const app = new AppBase(canvas);
    app.init(options);
    app.setCanvasFillMode(FILLMODE_FILL_WINDOW);
    app.setCanvasResolution(RESOLUTION_AUTO);
    app.scene.ambientLight = new Color(0.42, 0.47, 0.53);
    app.scene.fog.type = FOG_LINEAR;
    app.scene.fog.color = new Color(0.67, 0.78, 0.83);
    app.scene.fog.start = 45;
    app.scene.fog.end = 85;
    app.systems.rigidbody!.gravity.set(0, -18, 0);

    const scenes = new SceneManager(app);
    const onlineAccount = new OnlineAccount();
    const checkpointStorage = () => accountCheckpointStorage(window.localStorage, onlineAccount.accountId);
    const saves = new SaveSystem(checkpointStorage);
    const hospitalSaves = new HospitalSaveSystem(checkpointStorage);
    const episodeOneCheckpoint = createEpisodeOneCheckpointWriter(saves, (save) =>
        onlineAccount.signedIn ? onlineAccount.saveCheckpoint(1, save) : null
    );
    const accountRestore = onlineAccount.restore();
    let hospitalAssets: HospitalAssets | null = null;
    let hospitalLoading: Promise<HospitalAssets> | null = null;
    let sliceEndDismissed = false;
    let assets: GameAssets;
    let scene: FoundationScene | undefined;
    let journalOpen = false;
    let checkpointOpen = false;
    let mapOpen = false;
    let networkOpen = false;
    let controlsOpen = false;
    let liveSession: HospitalSession | null = null;
    const releaseModals = installModalFamily();
    let transitioning = false;
    let destroyed = false;
    let background = false;
    let controlsBlocked = true;
    let resumeState: { timeScale: number; autoRender: boolean; renderNextFrame: boolean } | null = null;
    let tutorialOpen = false;
    let practisedLesson: EntryLesson['id'] | null = null;
    let arrival: { elapsed: number; ready: boolean; failed: boolean; kind: 'beach' | 'hospital' } | null = null;
    // Free flow: the wave begins on its own once all three beach discoveries are made, and its warning
    // narration advances by itself until the player has to run.
    let waveCountdown = 0;
    let warningBeat = { id: '', elapsed: 0 };
    const needsLesson = () => !!scene?.entry.lesson && scene.entry.lesson.id !== practisedLesson;
    const focusGameplay = () => {
        if (scene && !destroyed && !controlsBlocked && document.hasFocus() && !document.querySelector('dialog[open]'))
            canvas.focus({ preventScroll: true });
    };
    const syncControls = () => {
        const paused =
            background ||
            transitioning ||
            journalOpen ||
            checkpointOpen ||
            mapOpen ||
            networkOpen ||
            controlsOpen ||
            tutorialOpen ||
            needsLesson() ||
            !!scene?.hospital?.viewer.state ||
            !!scene?.hospital?.phone?.state.opened ||
            sliceEndPanel.visible ||
            !!scene?.dialogue.state;
        const blocked =
            paused ||
            (!!scene?.hospital?.online && !liveSession?.connected) ||
            !!scene?.opening?.waitingToStart ||
            !!scene?.beach?.wave.blocksControls ||
            !!scene?.cutscene.state;
        const resuming = controlsBlocked && !blocked;
        controlsBlocked = blocked;
        scene?.setControlsEnabled(!blocked, paused);
        scene?.interactions.setSuspended(blocked || (!!scene?.beach && !scene.beach.wave.calm));
        const wavePhase = scene?.beach?.wave.progress.state.phase;
        const wavePlaying = wavePhase && wavePhase !== 'calm' && wavePhase !== 'complete';
        if (blocked && !wavePlaying && document.pointerLockElement === canvas) document.exitPointerLock();
        if (resuming) queueMicrotask(focusGameplay);
    };
    const closeJournal = () => {
        if (!journalOpen) return;
        journalOpen = false;
        journalPanel.render(null);
        syncControls();
        if (!scene?.dialogue.state && !checkpointOpen && !transitioning) canvas.focus({ preventScroll: true });
    };
    const renderJournal = () =>
        journalPanel.render(
            scene!.inventory.state,
            scene?.hospital ? 'No clues yet. Check your wristband to start the casebook.' : undefined,
            scene?.hospital ? 2 : 1
        );
    const toggleJournal = () => {
        if (
            !scene ||
            destroyed ||
            transitioning ||
            mapOpen ||
            networkOpen ||
            checkpointOpen ||
            sliceEndPanel.visible ||
            tutorialOpen ||
            needsLesson() ||
            scene.beach?.wave.blocksControls ||
            scene.hospital?.viewer.state ||
            scene.dialogue.state ||
            scene.cutscene.state
        )
            return;
        if (journalOpen) {
            closeJournal();
            return;
        }
        journalOpen = true;
        syncControls();
        renderJournal();
    };
    const closeCheckpoint = () => {
        if (!checkpointOpen || transitioning) return;
        checkpointOpen = false;
        checkpointPanel.render(null);
        renderWave();
        syncControls();
        if (!scene?.dialogue.state && !journalOpen) canvas.focus({ preventScroll: true });
    };
    const renderSlot = (message = '') =>
        scene?.hospital?.online
            ? checkpointPanel.render(saves.load(), message, 1, true)
            : scene?.hospital
              ? checkpointPanel.render(hospitalSaves.load(), message, 2)
              : checkpointPanel.render(saves.load(), message);
    const toggleCheckpoint = () => {
        if (
            !scene ||
            destroyed ||
            transitioning ||
            mapOpen ||
            networkOpen ||
            journalOpen ||
            tutorialOpen ||
            needsLesson() ||
            scene.dialogue.state ||
            scene.cutscene.state
        )
            return;
        if (checkpointOpen) {
            closeCheckpoint();
            return;
        }
        if (scene.hospital?.viewer.state || sliceEndPanel.visible) return;
        checkpointOpen = true;
        renderWave();
        syncControls();
        renderSlot();
    };
    const renderQuest = () => {
        if (!scene) return;
        const openingMission = scene.opening?.quest.state;
        journalPanel.setMission(
            scene.hospital
                ? scene.quest.state
                : (scene.beach?.quest.state ??
                      (openingMission && openingMission.completedCount < 2 ? openingMission : scene.entry.quest.state)),
            scene.area === 'tideline' ? scene.quest.state : null
        );
        if (scene.hospital) {
            hud.renderQuest(scene.quest.state, false, 'objectives complete');
            hud.renderOptionalQuest(null);
            hud.renderStory(null, 'hospital');
            renderWave();
            syncControls();
            return;
        }
        const opening = scene.opening?.quest.state ?? null;
        hud.renderQuest(
            scene.beach?.quest.state ?? (opening && opening.completedCount < 2 ? opening : scene.entry.quest.state),
            opening?.status === 'inactive'
        );
        hud.renderOptionalQuest(scene.area === 'tideline' ? scene.quest.state : null);
        hud.renderStory(opening, scene.area);
        renderWave();
        syncControls();
    };
    const renderBeachAudio = () => {
        const beach = scene?.beach;
        const sound = scene?.hospital?.audio ?? (beach ? (beach.wave.calm ? beach.audio : beach.wave.audio) : null);
        hud.renderBeachAudio(sound?.state ?? null, !!scene?.hospital);
        cutscenePanel.renderEnvironment(beach && !beach.wave.calm ? sound!.state : null);
    };
    const renderWave = () => {
        const beach = scene?.beach;
        const state = beach?.wave.progress.state ?? null;
        const ending = state?.phase === 'loading' || state?.phase === 'complete' ? state.phase : null;
        hud.renderWave(
            state,
            beach?.quest.state.status === 'completed',
            cutscenePanel.captionsEnabled || cutscenePanel.muted || beach?.wave.audio.state.phase !== 'playing'
        );
        hud.setCutsceneActive(!!scene?.cutscene.state || !!ending);
        waveEndPanel.render(checkpointOpen || networkOpen ? null : ending);
        renderBeachAudio();
        syncControls();
    };
    const bindScene = () => {
        if (!scene) return;
        practisedLesson = null;
        tutorialOpen = false;
        tutorialPanel.render(null);
        scene.interactions.onStateChange = (state) => hud.render(state);
        scene.quest.onStateChange = renderQuest;
        scene.entry.quest.onStateChange = renderQuest;
        if (scene.beach) {
            scene.beach.quest.onStateChange = renderQuest;
            scene.beach.audio.onStateChange = renderBeachAudio;
            scene.beach.wave.audio.onStateChange = renderBeachAudio;
            const owner = scene;
            scene.beach.wave.onStateChange = (state) => {
                if (scene !== owner || destroyed) return;
                const saved =
                    state.phase === 'complete'
                        ? episodeOneCheckpoint.automatic(owner, 'episode-01:after-blackout', owner.getSnapshot())
                        : undefined;
                renderWave();
                if (saved) {
                    waveEndPanel.feedback(
                        saved.result.status === 'ready'
                            ? 'Blackout checkpoint saved on this device.'
                            : 'Automatic save failed. Your previous checkpoint is intact. Use Save blackout checkpoint to retry.'
                    );
                    void saved.cloud?.catch(() => {
                        if (scene === owner && !destroyed)
                            waveEndPanel.feedback('Saved on this device. Your account could not sync.');
                    });
                }
            };
            scene.beach.audio.setMuted(cutscenePanel.muted);
            scene.beach.wave.audio.setMuted(cutscenePanel.muted);
        }
        if (scene.hospital?.audio) {
            scene.hospital.audio.onStateChange = renderBeachAudio;
            scene.hospital.audio.setMuted(cutscenePanel.muted);
        }
        renderBeachAudio();
        scene.entry.onArrivalRequested = beginArrival;
        if (scene.opening) scene.opening.quest.onStateChange = renderQuest;
        scene.cutscene.onStateChange = (state) => {
            scene?.present(state, cutscenePanel.reducedMotion);
            syncControls();
            cutscenePanel.render(state);
            renderWave();
            if (!state && !transitioning) canvas.focus({ preventScroll: true });
        };
        if (scene.opening) {
            scene.opening.media.onStateChange = (state) => cutscenePanel.renderMedia(state);
            scene.opening.media.setMuted(cutscenePanel.muted);
        }
        sliceEndDismissed = false;
        sliceEndPanel.render(false);
        hud.setOnline(!!scene.hospital?.online);
        if (scene.hospital) {
            if (scene.hospital.phone) {
                let phoneOpen = scene.hospital.phone.state.opened;
                scene.hospital.phone.onChange = (state) => {
                    if (state.opened !== phoneOpen) {
                        phoneOpen = state.opened;
                        syncControls();
                    }
                };
                scene.hospital.phone.setMuted(cutscenePanel.muted);
            }
            const { viewer } = scene.hospital;
            viewer.onStateChange = (state) => {
                cluePanel.render(state);
                syncControls();
                if (!state && !journalOpen && !checkpointOpen && !transitioning) canvas.focus({ preventScroll: true });
            };
            cluePanel.render(viewer.state);
        } else cluePanel.render(null);
        scene.inventory.onStateChange = (state) => {
            hud.renderInventory(state, !!scene?.hospital);
            if (journalOpen) renderJournal();
        };
        scene.dialogue.onStateChange = (state) => {
            syncControls();
            dialoguePanel.render(state);
            if (!state && !journalOpen && !checkpointOpen && !transitioning) canvas.focus({ preventScroll: true });
        };
        hud.render(scene.interactions.state);
        cutscenePanel.render(scene.cutscene.state);
        dialoguePanel.render(scene.dialogue.state);
        renderQuest();
        hud.renderInventory(scene.inventory.state, !!scene.hospital);
    };
    const replaceScene = (snapshot?: FoundationSnapshot) => {
        if (destroyed || transitioning) return;
        transitioning = true;
        syncControls();
        try {
            closeJournal();
            scene = scenes.load('foundation-scene', (root) => createFoundationScene(root, assets, snapshot));
            bindScene();
        } finally {
            transitioning = false;
            syncControls();
            if (!checkpointOpen) canvas.focus({ preventScroll: true });
        }
    };
    const ensureHospitalAssets = (): Promise<HospitalAssets> => {
        if (hospitalAssets) return Promise.resolve(hospitalAssets);
        hospitalLoading ??= loadHospitalAssets(app)
            .then((loaded) => {
                if (destroyed) {
                    loaded.destroy();
                    throw new Error('The game was closed while the hospital loaded.');
                }
                hospitalAssets = loaded;
                return loaded;
            })
            .finally(() => {
                hospitalLoading = null;
            });
        return hospitalLoading;
    };
    const openHospitalLobby = () => {
        networkOpen = true;
        networkPanel.render(true);
        renderWave();
        syncControls();
    };
    const resetScene = () => {
        if (!scene || destroyed || transitioning) return;
        if (scene.hospital?.online) {
            scene.interactions.say(
                'Your partner is still here. Finish the investigation together, or reload to leave the live ward.'
            );
            return;
        }
        closeCheckpoint();
        try {
            if (scene.hospital) openHospitalLobby();
            else replaceScene();
        } catch (error) {
            console.error('The area could not be reset.', error);
            checkpointOpen = true;
            syncControls();
            renderSlot('Reset failed. Your current area is still available.');
        }
    };
    const saveCheckpoint = () => {
        if (!scene || destroyed || transitioning || !checkpointOpen) return;
        if (scene.hospital?.online) {
            renderSlot(
                'This live investigation is retained by the ward server for two minutes after a disconnect. Your local checkpoint is unchanged.'
            );
            return;
        }
        if (scene.hospital) {
            const saved = hospitalSaves.save(scene.hospital.getSnapshot());
            if (saved.status === 'ready' && onlineAccount.signedIn) {
                checkpointPanel.render(saved, 'Saved on this device. Syncing your account…', 2);
                void onlineAccount
                    .saveCheckpoint(2, saved.save)
                    .then(
                        () => checkpointOpen && checkpointPanel.render(saved, 'Episode 2 checkpoint saved online.', 2)
                    )
                    .catch(
                        () =>
                            checkpointOpen &&
                            checkpointPanel.render(
                                saved,
                                'Saved on this device. We could not sync your account. Please try again later.',
                                2
                            )
                    );
                return;
            }
            checkpointPanel.render(
                saved.status === 'ready' ? saved : hospitalSaves.load(),
                saved.status === 'ready'
                    ? 'Episode 2 checkpoint saved.'
                    : saved.status === 'unavailable'
                      ? 'Checkpoint could not be saved. Browser storage may be blocked or full.'
                      : 'Current state could not be saved. Move to a clear spot and try again.',
                2
            );
            return;
        }
        const { result, cloud } = episodeOneCheckpoint.save(scene.getSnapshot());
        if (cloud) {
            checkpointPanel.render(result, 'Saved on this device. Syncing your account…');
            void cloud
                .then(() => checkpointOpen && checkpointPanel.render(result, 'Checkpoint saved online.'))
                .catch(
                    () =>
                        checkpointOpen &&
                        checkpointPanel.render(
                            result,
                            'Saved on this device. We could not sync your account. Please try again later.'
                        )
                );
            return;
        }
        const message =
            result.status === 'ready'
                ? scene.beach && !scene.beach.wave.calm && scene.beach.wave.progress.checkpoint === 'before-wave'
                    ? 'Safe beach checkpoint saved. Loading restarts before the warning.'
                    : 'Checkpoint saved.'
                : result.status === 'unavailable'
                  ? 'Checkpoint could not be saved. Browser storage may be blocked or full.'
                  : 'Current state could not be saved. Move to a clear spot and try again.';
        checkpointPanel.render(result.status === 'ready' ? result : saves.load(), message);
    };
    const loadCheckpoint = async () => {
        if (destroyed || transitioning || !checkpointOpen) return;
        if (scene?.hospital?.online) {
            renderSlot('Leave the live ward before loading a local checkpoint. Your local save has not changed.');
            return;
        }
        if (scene?.hospital) {
            let stored = hospitalSaves.load();
            let loadMessage = 'Checkpoint loaded. Close to resume exploring.';
            if (onlineAccount.signedIn) {
                try {
                    const cloud = await onlineAccount.loadCheckpoint(2);
                    if (cloud !== null) {
                        const remote = validateHospitalSave(cloud);
                        if (remote.status === 'ready') {
                            stored = remote;
                            hospitalSaves.save(remote.save.state);
                        } else if (stored.status === 'ready') {
                            loadMessage = 'Online checkpoint is invalid. Loaded your local copy.';
                        } else stored = remote;
                    } else if (stored.status === 'ready') await onlineAccount.saveCheckpoint(2, stored.save);
                } catch {
                    if (stored.status !== 'ready') {
                        checkpointPanel.render(
                            stored,
                            'Online checkpoint unavailable. Your local copy is unchanged.',
                            2
                        );
                        return;
                    }
                    loadMessage = 'Online checkpoint unavailable. Loaded your local copy.';
                }
            }
            if (stored.status !== 'ready') {
                checkpointPanel.render(stored, '', 2);
                return;
            }
            try {
                openHospitalLobby();
                checkpointPanel.render(stored, loadMessage, 2);
            } catch (error) {
                console.error('The Episode 2 checkpoint could not be loaded.', error);
                checkpointPanel.render(stored, 'Load failed. Your current area is still available.', 2);
            }
            return;
        }
        let result = saves.load();
        let loadMessage = '';
        if (onlineAccount.signedIn) {
            try {
                await accountRestore;
                const cloud = await onlineAccount.loadCheckpoint(1);
                if (cloud !== null) {
                    const remote = validateSaveState(cloud);
                    if (remote.status === 'ready') {
                        result = remote;
                        saves.save(remote.save.state);
                    } else if (result.status === 'ready') {
                        loadMessage = 'Online checkpoint is invalid. Loaded your local copy.';
                    } else result = remote;
                } else if (result.status === 'ready') await onlineAccount.saveCheckpoint(1, result.save);
            } catch {
                if (result.status !== 'ready') {
                    checkpointPanel.render(result, 'Online checkpoint unavailable. Your local copy is unchanged.');
                    return;
                }
                loadMessage = 'Online checkpoint unavailable. Loaded your local copy.';
            }
        }
        if (result.status !== 'ready') {
            checkpointPanel.render(result);
            return;
        }
        try {
            replaceScene(result.save.state);
            if (scene?.opening && !scene.opening.waitingToStart) scene.opening.media.start(true);
            scene?.beach?.audio.start();
            checkpointPanel.render(
                result,
                loadMessage ||
                    (result.save.state.wave === 'after-blackout'
                        ? 'Blackout checkpoint loaded. Close for replay and recovery options.'
                        : 'Checkpoint loaded. Close to resume exploring.')
            );
        } catch (error) {
            console.error('The checkpoint could not be loaded.', error);
            checkpointPanel.render(result, 'Load failed. Your current area is still available.');
        }
    };
    const deleteCheckpoint = async () => {
        if (destroyed || transitioning || !checkpointOpen) return;
        if (scene?.hospital?.online) {
            renderSlot('Your local checkpoint is preserved during live play.');
            return;
        }
        if (scene?.hospital) {
            if (onlineAccount.signedIn) {
                try {
                    await onlineAccount.deleteCheckpoint(2);
                } catch {
                    checkpointPanel.render(hospitalSaves.load(), 'Online checkpoint could not be deleted.', 2);
                    return;
                }
            }
            const removed = hospitalSaves.clear();
            checkpointPanel.render(
                hospitalSaves.load(),
                removed
                    ? 'Checkpoint deleted. Your current progress is still available.'
                    : 'Checkpoint could not be deleted.',
                2
            );
            return;
        }
        if (onlineAccount.signedIn) {
            try {
                await onlineAccount.deleteCheckpoint(1);
            } catch {
                checkpointPanel.render(saves.load(), 'Online checkpoint could not be deleted.');
                return;
            }
        }
        const deleted = saves.clear();
        checkpointPanel.render(
            saves.load(),
            deleted
                ? 'Checkpoint deleted. Your current progress is still available.'
                : 'Checkpoint could not be deleted.'
        );
    };
    const startOpening = () => {
        if (
            !scene ||
            destroyed ||
            transitioning ||
            journalOpen ||
            checkpointOpen ||
            tutorialOpen ||
            needsLesson() ||
            scene.dialogue.state ||
            scene.cutscene.state ||
            !scene.opening
        )
            return;
        try {
            scene.opening.start();
        } catch (error) {
            console.error('The story opening could not be started.', error);
            checkpointOpen = true;
            syncControls();
            checkpointPanel.render(saves.load(), 'The opening could not be started. Close this menu and try again.');
        }
    };
    const replayWave = (replay: boolean) => {
        if (
            !scene?.beach ||
            destroyed ||
            transitioning ||
            background ||
            checkpointOpen ||
            journalOpen ||
            scene.cutscene.state ||
            scene.dialogue.state
        )
            return;
        const snapshot = scene.getSnapshot();
        try {
            replaceScene({ ...snapshot, wave: 'before-wave', playerPosition: [...WAVE_PLAYER_MARK] });
            scene.beach?.audio.start();
            if (replay) scene.beach?.wave.start();
        } catch (error) {
            console.error('The beach replay could not be prepared.', error);
            if (scene.beach?.wave.progress.state.phase === 'complete')
                waveEndPanel.feedback(
                    'Replay could not be prepared. Your blackout and saved checkpoint are still available. Try again.'
                );
            else {
                checkpointOpen = true;
                syncControls();
                checkpointPanel.render(saves.load(), 'Replay failed. Close to resume, or load a saved checkpoint.');
            }
        }
    };
    const startStory = () => {
        if (!scene?.beach) {
            startOpening();
            return;
        }
        if (
            destroyed ||
            transitioning ||
            background ||
            checkpointOpen ||
            journalOpen ||
            scene.dialogue.state ||
            scene.cutscene.state
        )
            return;
        if (scene.beach.wave.progress.running) replayWave(true);
    };
    const hud = new GameHud(
        () => scene?.interactions.interact(),
        resetScene,
        toggleJournal,
        toggleCheckpoint,
        startStory,
        () => {
            if (!scene || destroyed || transitioning || background) return;
            const audio =
                scene.hospital?.audio ??
                (scene.beach ? (scene.beach.wave.calm ? scene.beach.audio : scene.beach.wave.audio) : null);
            if (!audio) return;
            const retry =
                audio.state.phase === 'blocked' || audio.state.phase === 'unavailable' || audio.state.phase === 'idle';
            cutscenePanel.muted = retry ? false : !audio.state.muted;
            audio.setMuted(cutscenePanel.muted);
            scene.hospital?.phone?.setMuted(cutscenePanel.muted);
            scene.beach?.audio.setMuted(cutscenePanel.muted);
            scene.beach?.wave.audio.setMuted(cutscenePanel.muted);
            if (retry) audio.start();
        },
        () => {
            if (!scene?.hospital || scene.hospital.online || transitioning) return;
            openHospitalLobby();
        },
        (open) => {
            controlsOpen = open;
            syncControls();
        }
    );
    const toggleMap = (open = !mapOpen) => {
        if (
            !scene ||
            transitioning ||
            (open &&
                (networkOpen ||
                    tutorialOpen ||
                    needsLesson() ||
                    scene.cutscene.state ||
                    scene.dialogue.state ||
                    scene.hospital?.viewer.state ||
                    sliceEndPanel.visible))
        )
            return;
        mapOpen = open;
        mapPanel.open(open);
        syncControls();
        if (!open && !journalOpen && !checkpointOpen) canvas.focus({ preventScroll: true });
    };
    const mapPanel = new MapPanel(toggleMap);
    const closeNetwork = () => {
        networkOpen = false;
        networkPanel.render(false);
        renderWave();
        syncControls();
    };
    const networkPanel = new HospitalNetworkPanel(async (signal) => {
        const session = new HospitalSession(() => onlineAccount.wardCredentials());
        const cancel = () => session.destroy();
        signal.addEventListener('abort', cancel, { once: true });
        session.onChange = () => networkPanel.feedback(session.status);
        try {
            await ensureHospitalAssets();
            if (signal.aborted) return;
            await session.connect();
            if (signal.aborted) return;
            scene = scenes.load('paired-hospital-scene', (root) =>
                createPairedHospitalScene(root, assets, hospitalAssets!, session)
            );
            liveSession?.destroy();
            liveSession = session;
            const updateWard = session.onChange;
            let connected = session.connected;
            session.onChange = () => {
                updateWard?.();
                if (connected === session.connected) return;
                connected = session.connected;
                syncControls();
            };
            bindScene();
            signal.removeEventListener('abort', cancel);
            closeNetwork();
            canvas.focus({ preventScroll: true });
        } catch (error) {
            session.destroy();
            throw error;
        } finally {
            signal.removeEventListener('abort', cancel);
        }
    }, closeNetwork);
    const dialoguePanel = new DialoguePanel(
        (nodeId, choiceId) => {
            scene?.dialogue.choose(nodeId, choiceId);
        },
        () => scene?.dialogue.close()
    );
    const journalPanel = new JournalPanel(
        closeJournal,
        (id) => {
            const clue = scene?.hospital?.getClue?.(id) ?? HOSPITAL_CLUES.find((c) => c.id === id);
            if (clue) scene?.hospital?.viewer.show(clue, true);
        },
        () => toggleMap(true)
    );
    const cluePanel = new CluePanel(() => scene?.hospital?.viewer.close());
    const checkpointPanel = new CheckpointPanel(saveCheckpoint, loadCheckpoint, deleteCheckpoint, closeCheckpoint);
    const cutscenePanel = new CutscenePanel(
        (cutsceneId, beatId) => {
            if (background || destroyed || transitioning) return;
            scene?.cutscene.advance(cutsceneId, beatId);
        },
        (cutsceneId) => {
            if (background || destroyed || transitioning) return;
            scene?.cutscene.skip(cutsceneId);
        },
        () => scene?.present(scene.cutscene.state, cutscenePanel.reducedMotion),
        (muted) => {
            scene?.opening?.media.setMuted(muted);
            scene?.beach?.audio.setMuted(muted);
            scene?.beach?.wave.audio.setMuted(muted);
            scene?.hospital?.audio?.setMuted(muted);
            scene?.hospital?.phone?.setMuted(muted);
        },
        () => {
            if (scene?.beach) scene.beach.wave.audio.start();
            else scene?.opening?.media.retry();
        }
    );
    const tutorialPanel = new TutorialPanel((id) => {
        if (!tutorialOpen || scene?.entry.lesson?.id !== id) return;
        practisedLesson = id;
        tutorialOpen = false;
        tutorialPanel.render(null);
        syncControls();
        canvas.focus({ preventScroll: true });
    });
    const beginArrival = () => {
        if (
            !scene ||
            destroyed ||
            transitioning ||
            !scene.entry.canQueue ||
            scene.entry.quest.state.completedCount !== 7
        )
            return;
        transitioning = true;
        arrival = { elapsed: 0, ready: false, failed: false, kind: 'beach' };
        syncControls();
        transitionPanel.render('loading');
    };
    const beginHospital = () => {
        if (
            !scene?.beach ||
            destroyed ||
            transitioning ||
            background ||
            scene.beach.wave.progress.state.phase !== 'complete'
        )
            return;
        transitioning = true;
        arrival = { elapsed: 0, ready: false, failed: false, kind: 'hospital' };
        syncControls();
        transitionPanel.render('loading', 'hospital');
        void startHospitalLoad();
    };
    const startHospitalLoad = () =>
        ensureHospitalAssets().catch((error: unknown) => {
            console.error('The Episode 2 assets could not be loaded.', error);
            if (arrival?.kind === 'hospital' && !destroyed) {
                arrival.failed = true;
                transitionPanel.render('error', 'hospital');
            }
        });
    const transitionPanel = new TransitionPanel(
        () => {
            if (!arrival?.failed || destroyed) return;
            arrival = { elapsed: 0, ready: false, failed: false, kind: arrival.kind };
            transitionPanel.render('loading', arrival.kind);
            if (arrival.kind === 'hospital') void startHospitalLoad();
        },
        () => {
            if (!arrival?.failed || destroyed) return;
            arrival = null;
            transitioning = false;
            transitionPanel.render(null);
            syncControls();
            canvas.focus({ preventScroll: true });
        }
    );
    const waveEndPanel = new WaveEndPanel(
        () => {
            if (!scene?.beach || destroyed || transitioning || scene.beach.wave.progress.state.phase !== 'complete')
                return;
            const { result, cloud } = episodeOneCheckpoint.save(scene.getSnapshot());
            waveEndPanel.feedback(
                result.status === 'ready'
                    ? cloud
                        ? 'Blackout checkpoint saved on this device. Syncing online…'
                        : 'Blackout checkpoint saved.'
                    : 'Checkpoint could not be saved. The previous checkpoint is intact. Try again.'
            );
            if (cloud)
                void cloud
                    .then(() => waveEndPanel.feedback('Blackout checkpoint saved online.'))
                    .catch(() =>
                        waveEndPanel.feedback(
                            'Saved on this device. We could not sync your account. Please try again from Save / load.'
                        )
                    );
        },
        () => replayWave(true),
        () => replayWave(false),
        toggleCheckpoint,
        beginHospital
    );
    const sliceEndPanel = new SliceEndPanel(
        () => {
            if (!scene?.hospital || destroyed || transitioning) return;
            if (scene.hospital.online) {
                sliceEndPanel.feedback(
                    'You escaped together. This live chapter is complete. Your local checkpoint is unchanged.'
                );
                return;
            }
            const result = hospitalSaves.save(scene.hospital.getSnapshot());
            sliceEndPanel.feedback(
                result.status === 'ready'
                    ? onlineAccount.signedIn
                        ? 'Episode 2 checkpoint saved on this device. Syncing online…'
                        : 'Episode 2 checkpoint saved.'
                    : 'Checkpoint could not be saved. The previous checkpoint is intact. Try again.'
            );
            if (result.status === 'ready' && onlineAccount.signedIn)
                void onlineAccount
                    .saveCheckpoint(2, result.save)
                    .then(() => sliceEndPanel.feedback('Episode 2 checkpoint saved online.'))
                    .catch(() =>
                        sliceEndPanel.feedback(
                            'Saved on this device. We could not sync your account. Please try again from Save / load.'
                        )
                    );
        },
        () => {
            sliceEndDismissed = true;
            sliceEndPanel.render(false);
            syncControls();
            canvas.focus({ preventScroll: true });
        },
        () => {
            if (destroyed || transitioning) return;
            if (scene?.hospital?.online) {
                sliceEndPanel.feedback('Reload to start a new live investigation. Your partner’s chapter is complete.');
                return;
            }
            try {
                openHospitalLobby();
            } catch (error) {
                console.error('The South Ward could not be restarted.', error);
                sliceEndPanel.feedback('The ward could not be restarted. Try again.');
            }
        }
    );

    const onKeyDown = ({ key, event }: KeyboardEvent) => {
        if (
            !event ||
            destroyed ||
            background ||
            transitioning ||
            event.repeat ||
            event.ctrlKey ||
            event.altKey ||
            event.metaKey
        )
            return;
        const target = event.target;
        if (target instanceof Element && target.closest('input, textarea, select, [contenteditable="true"]')) return;
        if (target instanceof Element && target.closest('dialog')) return;
        if (document.querySelector('dialog[open]') && key === KEY_E) return;
        if (mapOpen && key !== KEY_M) return;
        if (key === KEY_P) {
            event.preventDefault();
            toggleCheckpoint();
            return;
        }
        if (key === KEY_M) {
            event.preventDefault();
            toggleMap();
            return;
        }
        if (key === KEY_J) {
            event.preventDefault();
            toggleJournal();
            return;
        }
        if (key !== KEY_E || controlsBlocked || (target !== canvas && document.pointerLockElement !== canvas)) return;
        event.preventDefault();
        scene?.interactions.interact();
    };
    const syncActivity = () => {
        const inactive = document.hidden || !document.hasFocus();
        if (destroyed || inactive === background) return;
        background = inactive;
        if (background) {
            resumeState = {
                timeScale: app.timeScale,
                autoRender: app.autoRender,
                renderNextFrame: app.renderNextFrame
            };
            app.timeScale = 0;
            app.autoRender = false;
            app.renderNextFrame = false;
        } else if (resumeState) {
            app.timeScale = resumeState.timeScale;
            app.autoRender = resumeState.autoRender;
            app.renderNextFrame = resumeState.renderNextFrame;
            resumeState = null;
        }
        syncControls();
    };
    const resize = () => app.resizeCanvas();
    const quiet0 = () =>
        !journalOpen &&
        !checkpointOpen &&
        !mapOpen &&
        !controlsOpen &&
        !networkOpen &&
        !scene?.hospital?.viewer.state &&
        !scene?.hospital?.phone?.state.opened;
    const updatePresentation = (dt: number) => {
        if (!scene || destroyed || background) return;
        if (arrival) {
            if (arrival.failed || document.hidden || dt <= 0) return;
            arrival.elapsed += Math.min(dt, 0.1);
            if (!arrival.ready && arrival.elapsed >= 0.35 && (arrival.kind === 'beach' || hospitalAssets)) {
                try {
                    if (arrival.kind === 'beach') {
                        const snapshot = createBeachArrivalSnapshot(scene.getSnapshot());
                        scene = scenes.load('foundation-scene', (root) =>
                            createFoundationScene(root, assets, snapshot)
                        );
                        bindScene();
                        const saved = episodeOneCheckpoint.automatic(scene, 'episode-01:beach-arrival', snapshot);
                        if (saved && saved.result.status !== 'ready')
                            scene.interactions.say('Automatic save failed. Open Save / load to retry.');
                        void saved?.cloud?.catch(() => undefined);
                    }
                    arrival.ready = true;
                } catch (error) {
                    console.error(
                        arrival.kind === 'hospital'
                            ? 'The hospital could not be entered.'
                            : 'The beach could not be entered.',
                        error
                    );
                    arrival.failed = true;
                    transitionPanel.render('error', arrival.kind);
                    return;
                }
            }
            if (arrival.ready && arrival.elapsed >= 0.9) {
                const enteringHospital = arrival.kind === 'hospital';
                arrival = null;
                transitioning = false;
                transitionPanel.render(null);
                if (enteringHospital) openHospitalLobby();
                syncControls();
                scene.beach?.audio.start();
                canvas.focus({ preventScroll: true });
            }
            return;
        }
        if (transitioning) return;
        if (
            needsLesson() &&
            !tutorialOpen &&
            !journalOpen &&
            !checkpointOpen &&
            !scene.dialogue.state &&
            !scene.cutscene.state
        ) {
            tutorialOpen = true;
            syncControls();
            tutorialPanel.render(scene.entry.lesson);
        }
        scene.update(dt);
        if (scene.hospital?.complete && !sliceEndPanel.visible && !sliceEndDismissed && quiet0()) {
            sliceEndPanel.render(true, !!scene.hospital.online);
            syncControls();
        }
        const beach = scene.beach;
        const quiet = !journalOpen && !checkpointOpen && !tutorialOpen && !scene.dialogue.state;
        if (beach?.wave.calm && beach.quest.state.status === 'completed' && quiet && !scene.cutscene.state) {
            waveCountdown += Math.min(dt, 0.1);
            if (waveCountdown >= WAVE_AUTOSTART_DELAY) {
                waveCountdown = 0;
                beach.wave.start();
            }
        } else waveCountdown = 0;
        const playing = scene.cutscene.state;
        if (playing?.cutsceneId === WAVE_WARNING.id && quiet) {
            if (warningBeat.id !== playing.beat.id) warningBeat = { id: playing.beat.id, elapsed: 0 };
            warningBeat.elapsed += Math.min(dt, 0.1);
            if (warningBeat.elapsed >= warningBeatDuration(playing.beat.text))
                scene.cutscene.advance(playing.cutsceneId, playing.beat.id);
        } else if (!playing) warningBeat = { id: '', elapsed: 0 };
        const wave = scene.beach?.wave;
        cutscenePanel.renderWave(wave?.progress.state ?? null);
        if (wave)
            hud.renderWave(
                wave.progress.state,
                scene.beach!.quest.state.status === 'completed',
                cutscenePanel.captionsEnabled || cutscenePanel.muted || wave.audio.state.phase !== 'playing'
            );
        mapPanel.render(
            scene.getNavigation(),
            !!scene.cutscene.state ||
                !!scene.opening?.waitingToStart ||
                !!scene.dialogue.state ||
                journalOpen ||
                checkpointOpen ||
                networkOpen ||
                controlsOpen ||
                !!scene.hospital?.viewer.state ||
                !!scene.hospital?.phone?.state.opened ||
                sliceEndPanel.visible ||
                tutorialOpen
        );
        const anchors = scene.getScreenAnchors();
        cutscenePanel.setSpeakerAnchor(anchors.speaker);
        hud.setPromptAnchor(anchors.interaction);
    };
    app.on('update', updatePresentation);
    app.keyboard!.on(EVENT_KEYDOWN, onKeyDown);
    window.addEventListener('resize', resize);
    window.addEventListener('focus', syncActivity);
    window.addEventListener('blur', syncActivity);
    document.addEventListener('visibilitychange', syncActivity);
    document.addEventListener('close', focusGameplay, true);
    syncActivity();
    app.once('destroy', () => {
        destroyed = true;
        app.off('update', updatePresentation);
        window.removeEventListener('resize', resize);
        window.removeEventListener('focus', syncActivity);
        window.removeEventListener('blur', syncActivity);
        document.removeEventListener('visibilitychange', syncActivity);
        document.removeEventListener('close', focusGameplay, true);
        app.keyboard?.off(EVENT_KEYDOWN, onKeyDown);
        if (document.pointerLockElement === canvas) document.exitPointerLock();
        if (scene) {
            scene.dialogue.onStateChange = null;
            scene.cutscene.onStateChange = null;
        }
        journalOpen = false;
        checkpointOpen = false;
        arrival = null;
        scenes.destroy();
        scene = undefined;
        liveSession?.destroy();
        mapPanel.destroy();
        networkPanel.destroy();
        releaseModals();
        journalPanel.destroy();
        cluePanel.destroy();
        sliceEndPanel.destroy();
        hospitalAssets?.destroy();
        hospitalAssets = null;
        checkpointPanel.destroy();
        cutscenePanel.destroy();
        tutorialPanel.destroy();
        transitionPanel.destroy();
        waveEndPanel.destroy();
        dialoguePanel.destroy();
        hud.destroy();
    });

    try {
        const characters = await loadForestCharacters(app);
        // AppBase.start installs the Ammo world before scene bodies are created.
        app.start();
        await openForestEntrance(
            app,
            characters,
            () => replaceScene(),
            async () => {
                assets = await loadGameAssets(app);
            },
            {
                ready: accountRestore,
                configured: onlineAccount.configured,
                login: async (credentials) => {
                    await accountRestore;
                    await onlineAccount.login(credentials);
                },
                register: async (credentials) => {
                    await accountRestore;
                    return onlineAccount.register(credentials);
                },
                signedIn: () => onlineAccount.signedIn,
                signOut: () => onlineAccount.signOut()
            }
        );
        return app;
    } catch (error) {
        app.destroy();
        throw error;
    }
};
