import type { DraftStorage } from './draft-storage';

/**
 * Keeps drafts in memory only: they survive moving between pages, not a reload. For tests, and for devices where
 * nothing may be written to disk. Each call makes a new, empty store, so create it once.
 */
export function memoryDraftStorage(): DraftStorage {
  const entries = new Map<string, string>();
  return {
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => {
      entries.set(key, value);
    },
    removeItem: (key) => {
      entries.delete(key);
    },
    keys: () => [...entries.keys()],
  };
}
