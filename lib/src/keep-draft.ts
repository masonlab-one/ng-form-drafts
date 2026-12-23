import { DestroyRef, type WritableSignal, effect, inject, isSignal, signal, untracked } from '@angular/core';
import type { DraftAccess } from './draft-access';
import type { DraftHandle } from './draft-handle';
import { DraftStore } from './draft-store';
import { FORM_DRAFTS_CONFIG } from './form-drafts-config';
import type { KeepDraftOptions } from './keep-draft-options';
import type { KeptDraft } from './kept-draft';
import { stripSecrets } from './strip-secrets';

/**
 * Keeps a form's unsaved edits as a draft while the user works, and offers the draft back when the same record opens
 * again in the same scope. Call it in an injection context, such as a component's field initializer.
 *
 * @remarks
 * The draft is written after the user pauses, and at once when the component is destroyed. A state with no edits
 * since the record loaded removes its draft. Values are stored as JSON, without fields named like a password, secret or
 * token, nor the fields in `exclude`. A handle keeps to the scope it opened in: after a switch of user or organization
 * it neither offers nor keeps anything.
 *
 * @example
 * ```ts
 * readonly model = signal({ name: '', notes: '' });
 * readonly draft = keepDraft(this.model, { key: 'customer', recordId: () => this.id() });
 * ```
 */
export function keepDraft<T>(state: WritableSignal<T> | DraftAccess<T>, options: KeepDraftOptions<T>): DraftHandle<T> {
  const config = inject(FORM_DRAFTS_CONFIG, { optional: true });
  if (!config) {
    throw new Error('keepDraft() needs provideFormDrafts() in the application providers.');
  }
  const store = inject(DraftStore.token);
  const access: DraftAccess<T> = isSignal(state)
    ? {
        get: () => state(),
        set: (value) => {
          state.set(value);
        },
      }
    : state;
  const debounceMs = options.debounceMs ?? config.debounceMs ?? 800;
  const days = options.days ?? config.days ?? 7;
  const revive = options.revive ?? ((value: unknown) => value as T);
  const exclude = new Set(options.exclude ?? []);
  const serialise = (value: T): string => JSON.stringify(stripSecrets(value, exclude));

  const offered = signal<KeptDraft<T> | null>(null);
  let openedScope: string | null = null;
  let openedKey: string | null = null;
  // Counts openings and edits, so a draft read asynchronously is offered only to the opening that asked for it.
  let openings = 0;
  let baseline = '';
  let pending: { key: string; value: T; dirty: boolean } | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const flush = (): void => {
    clearTimeout(timer);
    timer = undefined;
    if (pending) {
      if (pending.dirty) {
        void store.write(pending.key, stripSecrets(pending.value, exclude));
      } else {
        void store.remove(pending.key);
      }
      pending = null;
    }
  };

  const cancel = (): void => {
    clearTimeout(timer);
    timer = undefined;
    pending = null;
  };

  effect(() => {
    const scope = store.scope();
    const record = options.recordId ? options.recordId() : '-';
    const ready = options.ready ? options.ready() : true;
    const value = access.get();
    const dirty = options.dirty?.();
    untracked(() => {
      openedScope ??= scope;
      // undefined: the record is not known yet; null: a new record, kept under `new` until it is saved.
      const key =
        scope === null || scope !== openedScope || record === undefined
          ? null
          : store.keyOf(scope, options.key, record ?? 'new');
      if (key === null || !ready) {
        if (openedKey !== null) {
          flush();
        }
        openedKey = null;
        openings++;
        offered.set(null);
        return;
      }
      const text = serialise(value);
      if (key !== openedKey) {
        flush();
        openedKey = key;
        baseline = text;
        const offer = (kept: { value: unknown; savedAt: Date } | null): void => {
          offered.set(
            kept && JSON.stringify(kept.value) !== text ? { value: revive(kept.value), savedAt: kept.savedAt } : null,
          );
        };
        const kept = store.read(key, days);
        if (kept instanceof Promise) {
          // An asynchronous storage answers later: offer the draft only if the form is still on this record, unedited.
          const opening = ++openings;
          offered.set(null);
          void kept.then((answer) => {
            if (opening === openings && openedKey === key) {
              offer(answer);
            }
          });
        } else {
          offer(kept);
        }
        return;
      }
      // An edit while a draft is offered, or still being read, is newer than the draft: it takes the draft's place.
      openings++;
      offered.set(null);
      pending = { key, value, dirty: dirty ?? text !== baseline };
      clearTimeout(timer);
      timer = setTimeout(flush, debounceMs);
    });
  });

  inject(DestroyRef).onDestroy(flush);

  return {
    offered: offered.asReadonly(),
    restore: () => {
      const draft = offered();
      if (draft) {
        offered.set(null);
        const current = untracked(() => access.get());
        // Secrets were never kept: they stay as the form holds them.
        access.set(isPlainObject(current) && isPlainObject(draft.value) ? { ...current, ...draft.value } : draft.value);
      }
    },
    discard: () => {
      if (offered() && openedKey !== null) {
        void store.remove(openedKey);
      }
      offered.set(null);
    },
    saved: () => {
      cancel();
      offered.set(null);
      if (openedKey !== null) {
        void store.remove(openedKey);
      }
      baseline = serialise(untracked(() => access.get()));
    },
  };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) && !(value instanceof Date);
}
