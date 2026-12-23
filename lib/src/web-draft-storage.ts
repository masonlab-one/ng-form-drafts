import type { DraftStorage } from './draft-storage';

/**
 * A {@link DraftStorage} over one of the browser's own storages, such as `localStorage`. Passing a `Storage` straight
 * to `provideFormDrafts` does the same.
 */
export function webDraftStorage(storage: Storage): DraftStorage {
  return {
    getItem: (key) => storage.getItem(key),
    setItem: (key, value) => {
      storage.setItem(key, value);
    },
    removeItem: (key) => {
      storage.removeItem(key);
    },
    keys: () =>
      Array.from({ length: storage.length }, (_, index) => storage.key(index)).filter(
        (key): key is string => key !== null,
      ),
  };
}
