import type { BeachAudioState } from '../episodes/episode-01/BeachAudio';
import { EVACUATION_CALL, SEPARATION_CALL } from '../episodes/episode-01/wave';
import type { WaveState } from '../episodes/episode-01/WaveProgress';
import type { ScreenPoint } from '../scenes/ScreenProjection';
import type { InteractionState } from '../systems/InteractionSystem';
import type { InventoryState } from '../systems/InventorySystem';
import type { QuestState } from '../systems/QuestSystem';

export class GameHud {
    private readonly root = document.createElement('div');
    private readonly prompt: HTMLElement;
    private readonly target: HTMLElement;
    private readonly message: HTMLElement;
    private readonly quest: HTMLElement;
    private readonly questTitle: HTMLElement;
    private readonly questStatus: HTMLElement;
    private readonly questObjective: HTMLElement;
    private readonly questProgress: HTMLElement;
    private readonly optionalQuest: HTMLElement;
    private readonly interactButton: HTMLButtonElement;
    private readonly resetButton: HTMLButtonElement;
    private readonly journalButton: HTMLButtonElement;
    private readonly checkpointButton: HTMLButtonElement;
    private readonly storyButton: HTMLButtonElement;
    private readonly beachAudioButton: HTMLButtonElement;
    private readonly eyebrow: HTMLElement;
    private readonly clueNotice: HTMLElement;
    private readonly waveCaption: HTMLElement;
    private waveKey = '';
    private hasTarget = false;
    private readonly onInteract: () => void;
    private readonly onReset: () => void;
    private readonly onJournal: () => void;
    private readonly onCheckpoint: () => void;
    private readonly onStory: () => void;
    private readonly onBeachAudio: () => void;
    private readonly networkButton: HTMLButtonElement;
    private readonly onNetwork: () => void;
    private readonly controlsDialog = document.createElement('dialog');
    private readonly controlsEvents = new AbortController();

    constructor(
        onInteract: () => void,
        onReset: () => void,
        onJournal: () => void,
        onCheckpoint: () => void,
        onStory: () => void,
        onBeachAudio: () => void,
        onNetwork: () => void,
        onControls: (open: boolean) => void
    ) {
        this.onInteract = onInteract;
        this.onReset = onReset;
        this.onJournal = onJournal;
        this.onCheckpoint = onCheckpoint;
        this.onStory = onStory;
        this.onBeachAudio = onBeachAudio;
        this.onNetwork = onNetwork;
        this.root.className = 'hud';
        this.root.innerHTML = `
            <div class="hud-summary">
                <section class="instructions" aria-label="Game controls">
                    <p class="eyebrow" data-mode>Tideline café</p>
                    <div class="hud-title">
                        <h1 class="game-logo"><img src="${import.meta.env.BASE_URL}assets/last-wave-logo.svg" alt="Last Wave" width="300" height="86" /></h1>
                        <button type="button" data-checkpoint aria-haspopup="dialog" aria-controls="checkpoint-menu" aria-keyshortcuts="P"><span class="desktop-controls"><kbd>P</kbd> · </span>Save / load</button>
                    </div>
                    <div class="hud-actions">
                        <button type="button" data-journal aria-haspopup="dialog" aria-controls="clue-journal">Journal</button>
                        <button type="button" data-beach-audio hidden>Beach sound</button>
                        <button type="button" data-network hidden>Find my partner</button>
                        <details class="controls-help">
                            <summary>Controls</summary>
                            <div class="controls-popover">
                                <p class="desktop-controls">Click to capture the mouse · <kbd>Esc</kbd> releases it</p>
                                <p class="desktop-controls"><kbd>WASD</kbd> to move · Hold <kbd>Shift</kbd> to run · <kbd>Space</kbd> to jump</p>
                                <p class="desktop-controls">Mouse to look · Scroll to zoom · <kbd>E</kbd> interact · <kbd>J</kbd> journal</p>
                                <p class="touch-controls">Drag left to move, right to look. Drag farther to sprint. Double-tap right to jump.</p>
                                <button type="button" data-reset>Restart the café</button>
                            </div>
                        </details>
                    </div>
                    <p class="clue-notice" data-clue-notice role="status" aria-live="polite" hidden></p>
                </section>
                <section class="quest-tracker" data-quest aria-labelledby="quest-title">
                    <div class="quest-heading">
                        <h2 id="quest-title" data-quest-title></h2>
                        <button type="button" data-story aria-haspopup="dialog" aria-controls="story-opening">Play story</button>
                    </div>
                    <div role="status" aria-live="polite" aria-atomic="true">
                        <p class="eyebrow" data-quest-status></p>
                        <p class="objective" data-quest-objective></p>
                        <p class="quest-progress" data-quest-progress></p>
                        <p class="optional-quest" data-optional-quest hidden></p>
                    </div>
                </section>
            </div>
            <div class="interaction" data-prompt hidden>
                <button type="button" data-interact>
                    <kbd class="desktop-controls">E</kbd>
                    <span data-target></span>
                </button>
            </div>
            <p class="interaction-message" data-message role="status" aria-live="polite" hidden></p>
            <p class="wave-caption" data-wave-caption role="status" aria-live="polite" hidden></p>
        `;
        this.prompt = this.root.querySelector<HTMLElement>('[data-prompt]')!;
        this.target = this.root.querySelector<HTMLElement>('[data-target]')!;
        this.message = this.root.querySelector<HTMLElement>('[data-message]')!;
        this.quest = this.root.querySelector<HTMLElement>('[data-quest]')!;
        this.questTitle = this.root.querySelector<HTMLElement>('[data-quest-title]')!;
        this.questStatus = this.root.querySelector<HTMLElement>('[data-quest-status]')!;
        this.questObjective = this.root.querySelector<HTMLElement>('[data-quest-objective]')!;
        this.questProgress = this.root.querySelector<HTMLElement>('[data-quest-progress]')!;
        this.optionalQuest = this.root.querySelector<HTMLElement>('[data-optional-quest]')!;
        this.interactButton = this.root.querySelector<HTMLButtonElement>('[data-interact]')!;
        this.resetButton = this.root.querySelector<HTMLButtonElement>('[data-reset]')!;
        this.journalButton = this.root.querySelector<HTMLButtonElement>('[data-journal]')!;
        this.checkpointButton = this.root.querySelector<HTMLButtonElement>('[data-checkpoint]')!;
        this.storyButton = this.root.querySelector<HTMLButtonElement>('[data-story]')!;
        this.beachAudioButton = this.root.querySelector<HTMLButtonElement>('[data-beach-audio]')!;
        this.eyebrow = this.root.querySelector<HTMLElement>('[data-mode]')!;
        this.clueNotice = this.root.querySelector<HTMLElement>('[data-clue-notice]')!;
        this.waveCaption = this.root.querySelector<HTMLElement>('[data-wave-caption]')!;
        this.networkButton = this.root.querySelector<HTMLButtonElement>('[data-network]')!;
        this.networkButton.addEventListener('click', onNetwork);
        this.root.querySelector('.hud-actions')!.append(this.storyButton);
        this.quest.hidden = true;
        this.controlsDialog.className = 'controls-panel';
        this.controlsDialog.setAttribute('aria-labelledby', 'controls-title');
        this.controlsDialog.innerHTML =
            '<div class="modal-heading"><p class="eyebrow">Field guide</p><button type="button" data-controls-close>Close</button></div><h2 id="controls-title">Stay in control.</h2>';
        const help = this.root.querySelector('.controls-help')!;
        this.controlsDialog.append(help.querySelector('.controls-popover')!);
        const controlsButton = document.createElement('button');
        controlsButton.type = 'button';
        controlsButton.textContent = 'Controls';
        controlsButton.setAttribute('aria-haspopup', 'dialog');
        help.replaceWith(controlsButton);
        const closeControls = () => {
            this.controlsDialog.close();
            onControls(false);
        };
        const controlsOptions = { signal: this.controlsEvents.signal };
        controlsButton.addEventListener(
            'click',
            () => {
                this.controlsDialog.showModal();
                onControls(true);
            },
            controlsOptions
        );
        this.controlsDialog
            .querySelector('[data-controls-close]')!
            .addEventListener('click', closeControls, controlsOptions);
        this.controlsDialog.addEventListener(
            'cancel',
            (e) => {
                e.preventDefault();
                closeControls();
            },
            controlsOptions
        );
        const mapHint = document.createElement('p');
        mapHint.textContent = 'M · Area map. Drag to pan, scroll to zoom. J · Bag and casebook. P · Local checkpoint.';
        this.controlsDialog.append(mapHint);
        document.body.append(this.controlsDialog);
        this.interactButton.addEventListener('click', onInteract);
        this.resetButton.addEventListener('click', onReset);
        this.journalButton.addEventListener('click', onJournal);
        this.checkpointButton.addEventListener('click', onCheckpoint);
        this.storyButton.addEventListener('click', onStory);
        this.beachAudioButton.addEventListener('click', onBeachAudio);
        document.body.append(this.root);
    }

    render({ targetLabel, message }: InteractionState) {
        this.hasTarget = targetLabel !== null;
        this.prompt.hidden = !this.hasTarget;
        this.target.textContent = targetLabel ?? '';
        this.message.hidden = message === null;
        this.message.textContent = message ?? '';
    }

    setPromptAnchor(point: ScreenPoint | null) {
        this.prompt.hidden = !this.hasTarget || !point;
        if (!point) return;
        this.prompt.style.setProperty('--prompt-x', `${Math.max(100, Math.min(window.innerWidth - 100, point.x))}px`);
        this.prompt.style.setProperty(
            '--prompt-y',
            `${Math.max(100, Math.min(window.innerHeight - 80, point.y + 22))}px`
        );
    }

    renderQuest(state: QuestState, openingPrompt = false, anyOrderProgress = 'beach moments shared') {
        this.quest.dataset.status = state.status;
        this.quest.dataset.order = state.order;
        this.questTitle.textContent = state.title;
        this.questStatus.textContent =
            state.order === 'any' && state.status !== 'completed'
                ? 'Explore at your pace · Any order'
                : {
                      inactive: 'Quest available',
                      active: 'Quest active',
                      completed: 'Quest complete'
                  }[state.status];
        this.questObjective.textContent =
            state.status === 'completed'
                ? state.completionMessage
                : openingPrompt
                  ? 'An afternoon at Tideline. Best enjoyed with sound.'
                  : state.order === 'any'
                    ? state.remainingObjectives.map(({ text }) => text).join(' · ')
                    : state.objective.text;
        this.questProgress.textContent = `${state.completedCount} / ${state.totalCount} ${state.order === 'any' ? anyOrderProgress : 'objectives complete'}`;
    }

    renderBeachAudio(state: BeachAudioState | null, hospital = false) {
        this.beachAudioButton.hidden = !state;
        if (!state) return;
        const retry = state.phase === 'blocked' || state.phase === 'unavailable' || state.phase === 'idle';
        this.beachAudioButton.textContent = retry
            ? hospital
                ? 'Enable ward sound'
                : 'Enable beach sound'
            : state.muted
              ? 'Sound: Off'
              : state.phase === 'loading'
                ? 'Loading sound…'
                : 'Sound: On';
        this.beachAudioButton.setAttribute('aria-pressed', String(!state.muted && !retry));
        this.beachAudioButton.title =
            state.phase === 'unavailable'
                ? 'Beach sound unavailable. Activate to retry.'
                : hospital
                  ? 'Hospital room tone and radio carrier'
                  : 'Gentle surf and distant gulls';
    }

    renderOptionalQuest(state: QuestState | null) {
        const visible = state && state.status !== 'inactive';
        this.optionalQuest.hidden = !visible;
        this.optionalQuest.textContent = visible
            ? `${state.title} · ${state.status === 'completed' ? state.completionMessage : state.objective.text}`
            : '';
    }

    renderInventory({ items }: InventoryState, hospital = false) {
        const hasBelongings = items.some((item) => item.kind === 'quest');
        const label = hospital ? 'Casebook' : hasBelongings ? 'Bag & journal' : 'Journal';
        this.journalButton.textContent = `${label}${items.length ? ` (${items.length})` : ''}`;
        const latest = items.at(-1);
        this.clueNotice.hidden = !latest;
        this.clueNotice.textContent = latest
            ? `${latest.kind === 'quest' ? (hospital ? 'Collected' : 'Packed') : 'Clue collected'}: ${latest.title}`
            : '';
    }

    renderStory(state: QuestState | null, area: 'tideline' | 'beach-arrival' | 'hospital') {
        this.waveKey = '';
        const started = state?.status !== 'inactive';
        this.root.dataset.area = area;
        this.networkButton.hidden = area !== 'hospital' || this.root.dataset.online === 'true';
        this.root.dataset.ready = String(!started);
        this.storyButton.hidden = !state;
        this.storyButton.textContent = started ? 'Replay intro' : 'Play story';
        this.resetButton.textContent =
            area === 'hospital'
                ? 'Restart the ward'
                : area === 'beach-arrival'
                  ? 'Restart the beach'
                  : 'Restart the café';
        this.eyebrow.textContent =
            area === 'hospital'
                ? 'Episode 02 · South Ward'
                : area === 'beach-arrival'
                  ? 'Episode 01 · Seafront Beach'
                  : state && state.completedCount >= 3
                    ? 'Episode 01 · Seafront Avenue'
                    : started
                      ? 'Episode 01 · Tideline café'
                      : 'Tideline café · Late afternoon';
    }

    renderWave(state: WaveState | null, ready: boolean, captions: boolean) {
        const phase = state?.phase ?? '';
        const running = phase === 'evacuating' || phase === 'separated';
        const key = `${phase}:${state?.gate}:${ready}`;
        this.root.dataset.wave = phase;
        if (key !== this.waveKey) {
            this.waveKey = key;
            if (state) {
                this.storyButton.hidden = !ready || !running;
                this.storyButton.textContent = 'Retry wave';
            }
            if (running) {
                this.quest.dataset.order = 'sequence';
                this.questTitle.textContent = 'Get to higher ground';
                this.questStatus.textContent = phase === 'separated' ? 'Separated · keep climbing' : 'Evacuate inland';
                this.questObjective.textContent = 'Follow the green arrows along the boardwalk and up the dune path.';
                this.questProgress.innerHTML =
                    '<span class="desktop-controls">WASD to move · Hold Shift to run</span><span class="touch-controls">Drag left to move. Drag farther to sprint.</span>';
            }
        }
        this.waveCaption.hidden = !running || !captions;
        const text =
            phase === 'separated'
                ? `${SEPARATION_CALL}\nThe crowd has come between you. Keep climbing!`
                : `Lifeguard: “${EVACUATION_CALL}”`;
        if (this.waveCaption.textContent !== text) this.waveCaption.textContent = text;
    }

    setCutsceneActive(active: boolean) {
        this.root.hidden = active;
    }

    setOnline(online: boolean) {
        this.root.dataset.online = String(online);
        this.networkButton.hidden = online || this.root.dataset.area !== 'hospital';
    }

    destroy() {
        this.controlsEvents.abort();
        this.controlsDialog.close();
        this.controlsDialog.remove();
        this.networkButton.removeEventListener('click', this.onNetwork);
        this.interactButton.removeEventListener('click', this.onInteract);
        this.resetButton.removeEventListener('click', this.onReset);
        this.journalButton.removeEventListener('click', this.onJournal);
        this.checkpointButton.removeEventListener('click', this.onCheckpoint);
        this.storyButton.removeEventListener('click', this.onStory);
        this.beachAudioButton.removeEventListener('click', this.onBeachAudio);
        this.root.remove();
    }
}
