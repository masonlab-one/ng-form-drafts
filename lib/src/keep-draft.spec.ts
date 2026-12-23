import {
  EnvironmentInjector,
  InjectionToken,
  type WritableSignal,
  createEnvironmentInjector,
  inject,
  runInInjectionContext,
  signal,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { injectFormDrafts, keepDraft, provideFormDrafts, type DraftHandle } from '@masonlab/ng-form-drafts';
import { freshTestBed } from '../../test/fresh-test-bed';

interface Customer {
  name: string;
  notes: string;
}

const scope = signal<string | null>('user-1');
const recordId = signal<string | null | undefined>('42');
const ready = signal(true);

interface CustomerPage {
  readonly model: WritableSignal<Customer>;
  readonly draft: DraftHandle<Customer>;
  readonly destroy: () => void;
}

// A page's injector: keepDraft runs in it, and destroying it is leaving the page.
function create(): CustomerPage {
  const injector = createEnvironmentInjector([], TestBed.inject(EnvironmentInjector));
  const model = signal<Customer>({ name: 'Acme', notes: '' });
  const draft = runInInjectionContext(injector, () =>
    keepDraft(model, { key: 'customer', recordId: () => recordId(), ready: () => ready() }),
  );
  return {
    model,
    draft,
    destroy: () => {
      injector.destroy();
    },
  };
}

function open(): CustomerPage {
  const page = create();
  TestBed.tick();
  return page;
}

function edit(page: CustomerPage, change: Partial<Customer>): void {
  page.model.update((value) => ({ ...value, ...change }));
  TestBed.tick();
}

const KEY = 'form-draft:user-1:customer:42';

describe('keepDraft', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    sessionStorage.clear();
    scope.set('user-1');
    recordId.set('42');
    ready.set(true);
    TestBed.configureTestingModule({ providers: [provideFormDrafts({ scope: () => scope() })] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('keeps an edit after the pause, under the scope, form and record', () => {
    const page = open();
    edit(page, { notes: 'call back' });
    expect(sessionStorage.getItem(KEY)).toBeNull();
    vi.advanceTimersByTime(800);
    const stored = JSON.parse(sessionStorage.getItem(KEY)!);
    expect(stored.value).toEqual({ name: 'Acme', notes: 'call back' });
  });

  it('keeps the edit at once when the page is destroyed before the pause ends', () => {
    const page = open();
    edit(page, { notes: 'typed fast' });
    page.destroy();
    expect(JSON.parse(sessionStorage.getItem(KEY)!).value.notes).toBe('typed fast');
  });

  it('offers the draft back when the record opens again, and restores it', () => {
    const first = open();
    edit(first, { notes: 'draft' });
    vi.advanceTimersByTime(800);
    freshTestBed();
    TestBed.configureTestingModule({ providers: [provideFormDrafts({ scope: () => scope() })] });

    const again = open();
    expect(again.draft.offered()?.value).toEqual({ name: 'Acme', notes: 'draft' });
    expect(again.draft.offered()?.savedAt).toBeInstanceOf(Date);
    again.draft.restore();
    TestBed.tick();
    expect(again.model().notes).toBe('draft');
    expect(again.draft.offered()).toBeNull();
  });

  it('drops the draft when the user discards it', () => {
    sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), value: { name: 'Acme', notes: 'old' } }));
    const page = open();
    page.draft.discard();
    expect(page.draft.offered()).toBeNull();
    expect(sessionStorage.getItem(KEY)).toBeNull();
    expect(page.model().notes).toBe('');
  });

  it('lets a new edit take the place of an offered draft', () => {
    sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), value: { name: 'Acme', notes: 'old' } }));
    const page = open();
    expect(page.draft.offered()).not.toBeNull();
    edit(page, { notes: 'new' });
    expect(page.draft.offered()).toBeNull();
    vi.advanceTimersByTime(800);
    expect(JSON.parse(sessionStorage.getItem(KEY)!).value.notes).toBe('new');
  });

  it('removes the draft when the edits are undone', () => {
    const page = open();
    edit(page, { notes: 'x' });
    vi.advanceTimersByTime(800);
    edit(page, { notes: '' });
    vi.advanceTimersByTime(800);
    expect(sessionStorage.getItem(KEY)).toBeNull();
  });

  it('drops the draft and starts over from the saved state after saved()', () => {
    const page = open();
    edit(page, { notes: 'x' });
    vi.advanceTimersByTime(800);
    page.draft.saved();
    expect(sessionStorage.getItem(KEY)).toBeNull();
    edit(page, { notes: 'x' });
    vi.advanceTimersByTime(800);
    expect(sessionStorage.getItem(KEY)).toBeNull();
  });

  it('does not offer a draft equal to the record', () => {
    sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), value: { name: 'Acme', notes: '' } }));
    expect(open().draft.offered()).toBeNull();
  });

  it('drops a draft older than the kept days', () => {
    sessionStorage.setItem(
      KEY,
      JSON.stringify({ at: Date.now() - 8 * 86_400_000, value: { name: 'Acme', notes: 'x' } }),
    );
    expect(open().draft.offered()).toBeNull();
    expect(sessionStorage.getItem(KEY)).toBeNull();
  });

  it('keeps nothing without a scope, or while the record is not known', () => {
    scope.set(null);
    recordId.set(undefined);
    const page = open();
    edit(page, { notes: 'x' });
    vi.advanceTimersByTime(800);
    scope.set('user-1');
    edit(page, { notes: 'y' });
    vi.advanceTimersByTime(800);
    expect(sessionStorage.length).toBe(0);
  });

  it('keeps the draft of a new record under new', () => {
    recordId.set(null);
    const page = open();
    edit(page, { notes: 'not saved yet' });
    vi.advanceTimersByTime(800);
    expect(JSON.parse(sessionStorage.getItem('form-draft:user-1:customer:new')!).value.notes).toBe('not saved yet');
  });

  it('keeps to the scope it opened in after a switch of organization', () => {
    const page = open();
    edit(page, { notes: 'org A' });
    scope.set('user-1:org-b');
    TestBed.tick();
    edit(page, { notes: 'typed after the switch' });
    vi.advanceTimersByTime(800);
    expect(JSON.parse(sessionStorage.getItem(KEY)!).value.notes).toBe('org A');
    expect(sessionStorage.getItem('form-draft:user-1%3Aorg-b:customer:42')).toBeNull();
    expect(page.draft.offered()).toBeNull();
  });

  it('never keeps secrets or excluded fields, and restores around them', () => {
    const model = signal({ name: 'Acme', password: 'hunter2', card: { pin: '1234', apiToken: 't' } });
    const draft = TestBed.runInInjectionContext(() =>
      keepDraft(model, { key: 'account', recordId: () => '1', exclude: ['pin'] }),
    );
    TestBed.tick();
    model.update((value) => ({ ...value, name: 'Acme Ltd' }));
    TestBed.tick();
    vi.advanceTimersByTime(800);
    const stored = sessionStorage.getItem('form-draft:user-1:account:1')!;
    expect(JSON.parse(stored).value).toEqual({ name: 'Acme Ltd', card: {} });
    expect(stored).not.toMatch(/hunter2|1234/);
    // Reopened with the secrets typed again: the draft fills the rest and leaves them alone.
    const reopened = signal({ name: 'Acme', password: 'typed-again', card: { pin: '9', apiToken: 'u' } });
    const again = TestBed.runInInjectionContext(() =>
      keepDraft(reopened, { key: 'account', recordId: () => '1', exclude: ['pin'] }),
    );
    TestBed.tick();
    again.restore();
    expect(reopened().name).toBe('Acme Ltd');
    expect(reopened().password).toBe('typed-again');
    expect(draft).toBeDefined();
  });

  it('keeps one draft per record and reads the next record when the id changes', () => {
    sessionStorage.setItem(
      'form-draft:user-1:customer:43',
      JSON.stringify({ at: Date.now(), value: { name: 'Acme', notes: 'for 43' } }),
    );
    const page = open();
    edit(page, { notes: 'for 42' });
    recordId.set('43');
    TestBed.tick();
    expect(JSON.parse(sessionStorage.getItem(KEY)!).value.notes).toBe('for 42');
    expect(page.draft.offered()?.value.notes).toBe('for 43');
  });

  it('waits for the record to load before it compares or offers', () => {
    sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), value: { name: 'Loaded', notes: 'draft' } }));
    ready.set(false);
    const page = open();
    expect(page.draft.offered()).toBeNull();
    page.model.set({ name: 'Loaded', notes: '' });
    ready.set(true);
    TestBed.tick();
    expect(page.draft.offered()?.value.notes).toBe('draft');
    vi.advanceTimersByTime(800);
    expect(JSON.parse(sessionStorage.getItem(KEY)!).value.notes).toBe('draft');
  });

  it('keeps nothing and never throws when storage refuses', () => {
    const broken = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('full');
      },
      removeItem: () => undefined,
      key: () => null,
      length: 0,
      clear: () => undefined,
    } satisfies Storage;
    freshTestBed();
    TestBed.configureTestingModule({ providers: [provideFormDrafts({ scope: () => 'u', storage: () => broken })] });
    const page = open();
    expect(() => {
      edit(page, { notes: 'x' });
      vi.advanceTimersByTime(800);
    }).not.toThrow();
  });

  it('needs provideFormDrafts', () => {
    freshTestBed();
    expect(() => create()).toThrow(/provideFormDrafts/);
  });

  it('reads the scope with inject, from the application injector', () => {
    const SESSION = new InjectionToken<{ user: () => string }>('Session');
    freshTestBed();
    TestBed.configureTestingModule({
      providers: [
        { provide: SESSION, useValue: { user: () => 'user-9' } },
        provideFormDrafts({ scope: () => inject(SESSION).user() }),
      ],
    });
    const page = open();
    edit(page, { notes: 'scoped' });
    vi.advanceTimersByTime(800);
    expect(sessionStorage.getItem('form-draft:user-9:customer:42')).not.toBeNull();
  });

  it('clears every draft on sign-out and purges expired ones', async () => {
    sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), value: 1 }));
    sessionStorage.setItem('form-draft:user-2:x:1', JSON.stringify({ at: Date.now() - 9 * 86_400_000, value: 1 }));
    sessionStorage.setItem('other-app', 'kept');
    const drafts = TestBed.runInInjectionContext(() => injectFormDrafts());
    await drafts.purgeExpired();
    expect(sessionStorage.getItem('form-draft:user-2:x:1')).toBeNull();
    expect(sessionStorage.getItem(KEY)).not.toBeNull();
    await drafts.clearAll();
    expect(sessionStorage.getItem(KEY)).toBeNull();
    expect(sessionStorage.getItem('other-app')).toBe('kept');
  });

  it('rebuilds values with revive', () => {
    sessionStorage.setItem(
      'form-draft:user-1:due:-',
      JSON.stringify({ at: Date.now(), value: '2026-12-31T00:00:00.000Z' }),
    );
    const due = signal(new Date('2026-01-01T00:00:00.000Z'));
    const draft = TestBed.runInInjectionContext(() =>
      keepDraft(due, { key: 'due', revive: (value) => new Date(value as string) }),
    );
    TestBed.tick();
    expect(draft.offered()?.value).toEqual(new Date('2026-12-31T00:00:00.000Z'));
  });
});
