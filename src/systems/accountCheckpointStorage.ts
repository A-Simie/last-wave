type CheckpointStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export const accountCheckpointStorage = (storage: CheckpointStorage, accountId: string | null): CheckpointStorage => {
    if (!accountId) throw new Error('Sign in to use checkpoints.');
    const scoped = (key: string) => `${key}:${encodeURIComponent(accountId)}`;
    return {
        getItem: (key) => storage.getItem(scoped(key)),
        setItem: (key, value) => storage.setItem(scoped(key), value),
        removeItem: (key) => storage.removeItem(scoped(key))
    };
};
