import type { InventoryState } from '../systems/InventorySystem';
import type { QuestState } from '../systems/QuestSystem';

export class JournalPanel {
    private readonly root = document.createElement('dialog');
    private readonly summary: HTMLElement;
    private readonly title: HTMLElement;
    private readonly empty: HTMLElement;
    private readonly entries: HTMLElement;
    private readonly closeButton: HTMLButtonElement;
    private readonly onClose: () => void;

    private readonly onCancel = (event: Event) => {
        event.preventDefault();
        this.onClose();
    };

    constructor(onClose: () => void, onReview?: (id: string) => void, onMap?: () => void) {
        this.onClose = onClose;
        this.root.id = 'clue-journal';
        this.root.className = 'journal-panel';
        this.root.setAttribute('aria-labelledby', 'journal-title');
        this.root.setAttribute('aria-describedby', 'journal-summary');
        this.root.innerHTML = `
            <div class="journal-heading">
                <p class="eyebrow">Inventory</p>
                <button type="button" data-journal-close>Close</button>
            </div>
            <h2 id="journal-title">Clue journal</h2>
            <p id="journal-summary"></p>
            <section class="journal-mission" aria-label="Current mission"><h3 data-mission-title>Investigation</h3><p data-mission-text></p><p data-mission-progress></p><button type="button" data-open-map>Open area map · M</button></section>
            <p data-journal-empty>No clues collected yet. Inspect the amber signal box to find one.</p>
            <div class="journal-entries" data-journal-entries></div>
            <p class="journal-hint desktop-controls">J or Esc closes. Click the scene to resume play.</p>
            <p class="journal-hint touch-controls">Close to resume exploring.</p>
        `;
        this.summary = this.root.querySelector<HTMLElement>('#journal-summary')!;
        this.title = this.root.querySelector<HTMLElement>('#journal-title')!;
        this.empty = this.root.querySelector<HTMLElement>('[data-journal-empty]')!;
        this.entries = this.root.querySelector<HTMLElement>('[data-journal-entries]')!;
        this.closeButton = this.root.querySelector<HTMLButtonElement>('[data-journal-close]')!;
        this.root.addEventListener('cancel', this.onCancel);
        this.closeButton.addEventListener('click', onClose);
        this.root.querySelector('[data-open-map]')!.addEventListener('click', () => onMap?.());
        this.entries.addEventListener('click', (event) => {
            const button =
                event.target instanceof Element ? event.target.closest<HTMLButtonElement>('[data-review]') : null;
            if (button) onReview?.(button.dataset.review!);
        });
        document.body.append(this.root);
    }

    render(
        state: InventoryState | null,
        emptyHint = 'No clues collected yet. Inspect the amber signal box to find one.',
        episode: 1 | 2 = 1
    ) {
        if (!state) {
            this.root.close();
            this.entries.replaceChildren();
            return;
        }

        const { items } = state;
        const belongings = items.filter((item) => item.kind === 'quest').length;
        const clues = items.length - belongings;
        this.title.textContent = episode === 2 ? 'Casebook' : belongings ? 'Bag & clue journal' : 'Clue journal';
        this.summary.textContent = `${clues} ${clues === 1 ? 'clue' : 'clues'} collected.${
            belongings
                ? episode === 2
                    ? ` ${belongings} ${belongings === 1 ? 'item' : 'items'} collected.`
                    : ` ${belongings} ${belongings === 1 ? 'item' : 'items'} in your bag.`
                : ''
        }`;
        this.empty.textContent = emptyHint;
        this.empty.hidden = items.length !== 0;
        this.entries.hidden = items.length === 0;
        this.entries.replaceChildren(
            ...items.map((item) => {
                const entry = document.createElement('article');
                entry.className = 'journal-entry';
                entry.dataset.itemId = item.id;
                const title = document.createElement('h3');
                title.textContent = item.title;
                const source = document.createElement('p');
                source.textContent = `${
                    item.kind === 'quest' ? (episode === 2 ? 'Item · ' : 'Belongings · ') : ''
                }Found at: ${item.source}`;
                const description = document.createElement('p');
                description.className = 'journal-description';
                description.textContent = item.description;
                entry.append(title, source, description);
                if (episode === 2 && item.kind === 'clue') {
                    const review = document.createElement('button');
                    review.type = 'button';
                    review.dataset.review = item.id;
                    review.textContent = 'Review evidence';
                    entry.append(review);
                }
                return entry;
            })
        );
        if (!this.root.open) {
            this.root.showModal();
            this.root.scrollTop = 0;
            this.closeButton.focus({ preventScroll: true });
        }
    }

    setMission(state: QuestState, optional: QuestState | null = null) {
        this.root.querySelector('[data-mission-title]')!.textContent = state.title;
        this.root.querySelector('[data-mission-text]')!.textContent =
            state.status === 'completed'
                ? state.completionMessage
                : state.remainingObjectives.map((o) => o.text).join(' · ');
        this.root.querySelector('[data-mission-progress]')!.textContent =
            `${state.completedCount} / ${state.totalCount} objectives complete`;
        if (optional && optional.status !== 'inactive')
            this.root.querySelector('[data-mission-progress]')!.textContent +=
                ` · ${optional.title}: ${optional.status === 'completed' ? optional.completionMessage : optional.objective.text}`;
    }

    destroy() {
        this.root.close();
        this.root.removeEventListener('cancel', this.onCancel);
        this.closeButton.removeEventListener('click', this.onClose);
        this.root.remove();
    }
}
