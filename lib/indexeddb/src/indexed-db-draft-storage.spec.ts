import 'fake-indexeddb/auto';
import { indexedDbDraftStorage } from '@masonlab/ng-form-drafts/indexeddb';

describe('indexedDbDraftStorage', () => {
  it('sets, gets, lists and removes text', async () => {
    const storage = indexedDbDraftStorage({ databaseName: 'unit', storeName: 'kept' });
    expect(await storage.getItem('a')).toBeNull();
    await storage.setItem('a', 'one');
    await storage.setItem('b', 'two');
    await storage.setItem('a', 'three');
    expect(await storage.getItem('a')).toBe('three');
    expect([...(await storage.keys())].sort()).toEqual(['a', 'b']);
    await storage.removeItem('a');
    expect(await storage.keys()).toEqual(['b']);
  });

  it('shares the database between instances, as tabs do', async () => {
    await indexedDbDraftStorage({ databaseName: 'shared' }).setItem('k', 'v');
    expect(await indexedDbDraftStorage({ databaseName: 'shared' }).getItem('k')).toBe('v');
  });

  it('rejects without IndexedDB, so the form keeps nothing', async () => {
    const original = globalThis.indexedDB;
    // @ts-expect-error simulating a browser without IndexedDB
    delete globalThis.indexedDB;
    try {
      await expect(indexedDbDraftStorage({ databaseName: 'none' }).getItem('k')).rejects.toThrow('not available');
    } finally {
      globalThis.indexedDB = original;
    }
  });
});
