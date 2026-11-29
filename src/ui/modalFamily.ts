const STAMP =
    '<svg viewBox="0 0 48 44" aria-hidden="true"><path d="M24 8c-20-12-29 27-10 31 5 4 8 0 10 0s6 4 11 0C55 34 43-3 24 8Z" fill="none" stroke="currentColor" stroke-width="2"/><path d="m23 9 3-7m-14 15 8 5-10 3m25-8-8 5 10 3M12 29l5 4 5-3 5 3 8-5" fill="none" stroke="currentColor" stroke-width="2"/></svg>';

/** Native dialogs own trapping and restoration; this layer shares decoration and consumes modal shortcuts. */
export const installModalFamily = () => {
    const events = new AbortController();
    const decorate = () =>
        document
            .querySelectorAll<HTMLDialogElement>('dialog:not(.cutscene-panel):not([data-modal-family])')
            .forEach((dialog) => {
                dialog.dataset.modalFamily = 'halloween';
                const stamp = document.createElement('span');
                stamp.className = 'modal-stamp';
                stamp.innerHTML = STAMP;
                stamp.setAttribute('aria-hidden', 'true');
                dialog.prepend(stamp);
                dialog.addEventListener(
                    'keydown',
                    (e) => {
                        if (
                            e.target instanceof Element &&
                            e.target.closest('input,textarea,select,[contenteditable=true]')
                        )
                            return;
                        const shortcut =
                            dialog.id === 'clue-journal'
                                ? 'j'
                                : dialog.id === 'checkpoint-menu'
                                  ? 'p'
                                  : dialog.classList.contains('map-panel')
                                    ? 'm'
                                    : '';
                        if (shortcut && e.key.toLowerCase() === shortcut && !e.repeat) {
                            e.preventDefault();
                            e.stopPropagation();
                            dialog
                                .querySelector<HTMLButtonElement>(
                                    '[data-journal-close],[data-checkpoint-close],[data-close]'
                                )
                                ?.click();
                        }
                        if (dialog.id === 'clue-view' && e.key === 'Enter' && e.target === dialog) {
                            e.preventDefault();
                            dialog.querySelector<HTMLButtonElement>('[data-clue-close]')?.click();
                        }
                    },
                    { signal: events.signal }
                );
            });
    const observer = new MutationObserver(decorate);
    observer.observe(document.body, { childList: true, subtree: true });
    decorate();
    return () => {
        observer.disconnect();
        events.abort();
    };
};
