import type { DraftStorage } from '@masonlab/ng-form-drafts';
import type { IndexedDbDraftStorageOptions } from './indexed-db-draft-storage-options';

/**
 * Keeps drafts in the browser's IndexedDB: they survive closing the browser, until they expire (the `days` option) or
 * are cleared, every tab of the site shares them, and the room is far larger than local storage's few megabytes.
 * Reads are asynchronous, so a kept draft is offered a moment after the form opens. Without IndexedDB (an old private
 * window, a server render) nothing is kept. The database opens on first use; create the storage once.
 *
 * @example
 * ```ts
 * import { indexedDbDraftStorage } from '@masonlab/ng-form-drafts/indexeddb';
 *
 * const drafts = indexedDbDraftStorage();
 * provideFormDrafts({ scope: () => inject(Session).userId(), storage: () => drafts });
 * ```
 */
export function indexedDbDraftStorage(options: IndexedDbDraftStorageOptions = {}): DraftStorage {
  const databaseName = options.databaseName ?? 'form-drafts';
  const storeName = options.storeName ?? 'drafts';
  let database: Promise<IDBDatabase> | undefined;

  const open = (): Promise<IDBDatabase> => {
    database ??= new Promise<IDBDatabase>((resolve, reject) => {
      const factory = (globalThis as { indexedDB?: IDBFactory }).indexedDB;
      if (!factory) {
        reject(new Error('IndexedDB is not available.'));
        return;
      }
      const request = factory.open(databaseName, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(storeName)) {
          request.result.createObjectStore(storeName);
        }
      };
      request.onsuccess = () => {
        const opened = request.result;
        // Another tab upgrading the database asks this one to let go; the next call opens it again.
        opened.onversionchange = () => {
          opened.close();
          database = undefined;
        };
        resolve(opened);
      };
      request.onerror = () => {
        database = undefined;
        reject(request.error ?? new Error('IndexedDB did not open.'));
      };
    });
    return database;
  };

  const run = async <R>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<R>): Promise<R> => {
    const opened = await open();
    return new Promise<R>((resolve, reject) => {
      const transaction = opened.transaction(storeName, mode);
      const request = action(transaction.objectStore(storeName));
      // Settle when the transaction commits, so a write is on disk before the next read.
      transaction.oncomplete = () => {
        resolve(request.result);
      };
      transaction.onerror = () => {
        reject(transaction.error ?? request.error ?? new Error('IndexedDB transaction failed.'));
      };
      transaction.onabort = () => {
        reject(transaction.error ?? new Error('IndexedDB transaction aborted.'));
      };
    });
  };

  return {
    getItem: async (key) => {
      const value: unknown = await run('readonly', (store) => store.get(key));
      return typeof value === 'string' ? value : null;
    },
    setItem: async (key, value) => {
      await run('readwrite', (store) => store.put(value, key));
    },
    removeItem: async (key) => {
      await run('readwrite', (store) => store.delete(key));
    },
    keys: async () => {
      const keys = await run('readonly', (store) => store.getAllKeys());
      return keys.filter((key): key is string => typeof key === 'string');
    },
  };
}
