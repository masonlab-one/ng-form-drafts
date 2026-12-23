import { EnvironmentInjector, createEnvironmentInjector, runInInjectionContext, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  type DraftStorage,
  injectFormDrafts,
  keepDraft,
  localDraftStorage,
  memoryDraftStorage,
  provideFormDrafts,
} from '@masonlab/ng-form-drafts';
import { indexedDbDraftStorage } from '@masonlab/ng-form-drafts/indexeddb';
import 'fake-indexeddb/auto';

interface Customer {
  name: string;
  notes: string;
}

const KEY = 'form-draft:user-1:customer:42';

function open(): {
  model: ReturnType<typeof signal<Customer>>;
  draft: ReturnType<typeof keepDraft<Customer>>;
  destroy: () => void;
} {
  const injector = createEnvironmentInjector([], TestBed.inject(EnvironmentInjector));
  const model = signal<Customer>({ name: 'Acme', notes: '' });
  const draft = runInInjectionContext(injector, () => keepDraft(model, { key: 'customer', recordId: () => '42' }));
  TestBed.tick();
  return {
    model,
    draft,
    destroy: () => {
      injector.destroy();
    },
  };
}

// A storage that answers later, like IndexedDB, over a map the test can read.
function slowStorage(entries: Map<string, string>, delayMs = 5): DraftStorage {
  const later = <R>(value: () => R): Promise<R> =>
    new Promise((resolve) => {
      setTimeout(() => {
        resolve(value());
      }, delayMs);
    });
  return {
    getItem: (key) => later(() => entries.get(key) ?? null),
    setItem: (key, value) => later(() => void entries.set(key, value)),
    removeItem: (key) => later(() => void entries.delete(key)),
    keys: () => later(() => [...entries.keys()]),
  };
}

async function settle(ms = 20): Promise<void> {
  await vi.advanceTimersByTimeAsync(ms);
  TestBed.tick();
}

describe('draft storage', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    sessionStorage.clear();
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('keeps drafts in local storage when chosen', () => {
    TestBed.configureTestingModule({
      providers: [provideFormDrafts({ scope: () => 'user-1', storage: localDraftStorage })],
    });
    const page = open();
    page.model.set({ name: 'Acme', notes: 'kept for tomorrow' });
    TestBed.tick();
    vi.advanceTimersByTime(800);
    expect(JSON.parse(localStorage.getItem(KEY)!).value.notes).toBe('kept for tomorrow');
    expect(sessionStorage.getItem(KEY)).toBeNull();
    page.destroy();
    expect(open().draft.offered()?.value.notes).toBe('kept for tomorrow');
  });

  it('still takes a browser Storage as it is', () => {
    TestBed.configureTestingModule({
      providers: [provideFormDrafts({ scope: () => 'user-1', storage: () => localStorage })],
    });
    localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), value: { name: 'Acme', notes: 'old' } }));
    expect(open().draft.offered()?.value.notes).toBe('old');
  });

  it('keeps drafts in memory across pages', () => {
    const memory = memoryDraftStorage();
    TestBed.configureTestingModule({
      providers: [provideFormDrafts({ scope: () => 'user-1', storage: () => memory })],
    });
    const page = open();
    page.model.set({ name: 'Acme', notes: 'in memory' });
    TestBed.tick();
    page.destroy();
    expect(sessionStorage.length).toBe(0);
    expect(open().draft.offered()?.value.notes).toBe('in memory');
  });

  it('offers a draft from an asynchronous storage once it answers', async () => {
    const entries = new Map([[KEY, JSON.stringify({ at: Date.now(), value: { name: 'Acme', notes: 'from disk' } })]]);
    TestBed.configureTestingModule({
      providers: [provideFormDrafts({ scope: () => 'user-1', storage: () => slowStorage(entries) })],
    });
    const page = open();
    expect(page.draft.offered()).toBeNull();
    await settle();
    expect(page.draft.offered()?.value.notes).toBe('from disk');
    page.draft.restore();
    expect(page.model().notes).toBe('from disk');
  });

  it('does not offer a late draft over an edit made while it was read', async () => {
    const entries = new Map([[KEY, JSON.stringify({ at: Date.now(), value: { name: 'Acme', notes: 'from disk' } })]]);
    TestBed.configureTestingModule({
      providers: [provideFormDrafts({ scope: () => 'user-1', storage: () => slowStorage(entries) })],
    });
    const page = open();
    page.model.set({ name: 'Acme', notes: 'typed first' });
    TestBed.tick();
    await settle();
    expect(page.draft.offered()).toBeNull();
    await settle(800);
    expect(JSON.parse(entries.get(KEY)!).value.notes).toBe('typed first');
  });

  it('clears and purges an asynchronous storage', async () => {
    const entries = new Map([
      [KEY, JSON.stringify({ at: Date.now(), value: 1 })],
      ['form-draft:user-2:x:1', JSON.stringify({ at: Date.now() - 9 * 86_400_000, value: 1 })],
      ['other-app', 'kept'],
    ]);
    TestBed.configureTestingModule({
      providers: [provideFormDrafts({ scope: () => 'user-1', storage: () => slowStorage(entries) })],
    });
    const drafts = TestBed.runInInjectionContext(() => injectFormDrafts());
    const purged = drafts.purgeExpired();
    await settle();
    await purged;
    expect([...entries.keys()].sort()).toEqual([KEY, 'other-app']);
    const cleared = drafts.clearAll();
    await settle();
    await cleared;
    expect([...entries.keys()]).toEqual(['other-app']);
  });

  it('keeps nothing and never throws when the storage fails', async () => {
    const broken: DraftStorage = {
      getItem: () => Promise.reject(new Error('quota')),
      setItem: () => {
        throw new Error('quota');
      },
      removeItem: () => Promise.reject(new Error('quota')),
      keys: () => Promise.reject(new Error('quota')),
    };
    TestBed.configureTestingModule({
      providers: [provideFormDrafts({ scope: () => 'user-1', storage: () => broken })],
    });
    const page = open();
    page.model.set({ name: 'Acme', notes: 'lost, quietly' });
    TestBed.tick();
    await settle(800);
    page.destroy();
    await expect(TestBed.runInInjectionContext(() => injectFormDrafts()).clearAll()).resolves.toBeUndefined();
  });

  it('keeps drafts in IndexedDB', async () => {
    vi.useRealTimers();
    const storage = indexedDbDraftStorage({ databaseName: 'drafts-test' });
    TestBed.configureTestingModule({
      providers: [provideFormDrafts({ scope: () => 'user-1', storage: () => storage, debounceMs: 1 })],
    });
    const page = open();
    page.model.set({ name: 'Acme', notes: 'in IndexedDB' });
    TestBed.tick();
    page.destroy();
    await vi.waitFor(async () => {
      expect(await storage.getItem(KEY)).not.toBeNull();
    });
    const again = open();
    await vi.waitFor(() => {
      TestBed.tick();
      expect(again.draft.offered()?.value.notes).toBe('in IndexedDB');
    });
    await TestBed.runInInjectionContext(() => injectFormDrafts()).clearAll();
    expect(await storage.keys()).toEqual([]);
  });
});
