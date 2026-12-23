import { InjectionToken, Injector, inject, runInInjectionContext } from '@angular/core';
import type { DraftStorage } from './draft-storage';
import type { FormDraftsOptions } from './form-drafts-options';
import { FORM_DRAFTS_CONFIG } from './form-drafts-config';
import { sessionDraftStorage } from './session-draft-storage';
import { webDraftStorage } from './web-draft-storage';

const DAY_MS = 86_400_000;

interface StoredDraft {
  readonly at: number;
  readonly value: unknown;
}

/** A kept draft as read back. */
interface ReadDraft {
  readonly value: unknown;
  readonly savedAt: Date;
}

/** A value now, or one a storage promises. */
type Answer<R> = R | Promise<R>;

function isStoredDraft(value: unknown): value is StoredDraft {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as { at?: unknown }).at === 'number' &&
    'value' in value
  );
}

function isDraftStorage(value: DraftStorage | Storage): value is DraftStorage {
  return typeof (value as Partial<DraftStorage>).keys === 'function';
}

function isPromise<R>(value: Answer<R>): value is Promise<R> {
  return typeof (value as { then?: unknown } | null)?.then === 'function';
}

/**
 * Reads and writes drafts in the configured storage, which may answer at once or later. Storage that is missing, full
 * or refused (a private window, a sandboxed frame) keeps nothing and never throws: losing a draft must not break the
 * form. Synchronous storage answers synchronously, so a draft is offered as the form opens.
 */
export class DraftStore {
  /** The application's one store. */
  static readonly token = new InjectionToken<DraftStore>('DraftStore', {
    providedIn: 'root',
    factory: () => new DraftStore(inject(FORM_DRAFTS_CONFIG, { optional: true }), inject(Injector)),
  });

  private resolved: DraftStorage | null | undefined;

  constructor(
    private readonly config: FormDraftsOptions | null,
    private readonly injector: Injector,
  ) {}

  /** The start of every key this package writes. */
  get prefix(): string {
    return this.config?.prefix ?? 'form-draft';
  }

  /** Whose drafts these are now, or null when there is no one (signed out). */
  scope(): string | null {
    const scope = this.config ? runInInjectionContext(this.injector, this.config.scope) : undefined;
    return scope === null || scope === undefined || scope === '' ? null : scope;
  }

  /** The key of one draft. */
  keyOf(scope: string, name: string, recordId: string): string {
    return [this.prefix, scope, name, recordId].map((part) => encodeURIComponent(part)).join(':');
  }

  /**
   * The kept draft under a key, if there is one that has not expired, now or once the storage answers. An expired or
   * broken entry is removed.
   */
  read(key: string, days: number): Answer<ReadDraft | null> {
    const storage = this.storage();
    if (!storage) {
      return null;
    }
    return this.settle(
      () => storage.getItem(key),
      null,
      (text) => {
        if (text === null) {
          return null;
        }
        const stored = this.parse(text);
        if (stored === null || Date.now() - stored.at > days * DAY_MS) {
          void this.remove(key);
          return null;
        }
        return { value: stored.value, savedAt: new Date(stored.at) };
      },
    );
  }

  /** Keeps a value under a key, stamped with the current time; settles when the storage has it, never rejects. */
  write(key: string, value: unknown): Answer<void> {
    const storage = this.storage();
    const text = JSON.stringify({ at: Date.now(), value } satisfies StoredDraft);
    return this.settle(
      () => storage?.setItem(key, text),
      undefined,
      () => undefined,
    );
  }

  /** Drops the draft under a key; settles when the storage has dropped it, never rejects. */
  remove(key: string): Answer<void> {
    const storage = this.storage();
    return this.settle(
      () => storage?.removeItem(key),
      undefined,
      () => undefined,
    );
  }

  /** Drops every draft this package wrote, in any scope. */
  clearAll(): Promise<void> {
    return this.eachKey((key) => this.remove(key));
  }

  /** Drops every draft older than the configured days. */
  purgeExpired(): Promise<void> {
    const days = this.config?.days ?? 7;
    return this.eachKey((key) => this.read(key, days));
  }

  private eachKey(action: (key: string) => unknown): Promise<void> {
    const storage = this.storage();
    if (!storage) {
      return Promise.resolve();
    }
    const start = `${encodeURIComponent(this.prefix)}:`;
    return Promise.resolve(
      this.settle(
        () => storage.keys(),
        undefined,
        async (keys) => {
          await Promise.all(
            keys.filter((key) => key.startsWith(start)).map((key) => Promise.resolve(action(key)).catch(() => null)),
          );
        },
      ),
    );
  }

  // The storage, resolved once from the option; the tab's session storage by default.
  private storage(): DraftStorage | null {
    if (this.resolved === undefined) {
      const chosen = this.attempt(() =>
        runInInjectionContext(this.injector, this.config?.storage ?? sessionDraftStorage),
      );
      this.resolved = chosen ? (isDraftStorage(chosen) ? chosen : webDraftStorage(chosen)) : null;
    }
    return this.resolved;
  }

  // Runs a storage call and maps its answer, at once or when it settles; a throw or rejection gives the fallback.
  private settle<R, M>(call: () => Answer<R>, fallback: M, map: (answer: R) => Answer<M>): Answer<M> {
    let answer: Answer<R>;
    try {
      answer = call();
    } catch {
      return fallback;
    }
    if (isPromise(answer)) {
      return answer.then(map).catch(() => fallback);
    }
    try {
      return map(answer);
    } catch {
      return fallback;
    }
  }

  private parse(text: string): StoredDraft | null {
    try {
      const value: unknown = JSON.parse(text);
      return isStoredDraft(value) ? value : null;
    } catch {
      return null;
    }
  }

  private attempt<R>(action: () => R): R | undefined {
    try {
      return action();
    } catch {
      return undefined;
    }
  }
}
