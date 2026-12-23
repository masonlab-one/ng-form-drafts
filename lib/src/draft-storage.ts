/**
 * Where drafts are kept: a small key-value store of text. Each method may answer at once or with a promise, so the
 * browser's own storages and asynchronous ones such as IndexedDB fit the same shape. A method that throws or rejects
 * keeps nothing; the form carries on.
 *
 * @example
 * ```ts
 * provideFormDrafts({ scope: () => inject(Session).userId(), storage: () => localDraftStorage() });
 * ```
 */
export interface DraftStorage {
  /** The text kept under a key, or null when there is none. */
  getItem(key: string): string | null | Promise<string | null>;
  /** Keeps text under a key, replacing what was there. */
  setItem(key: string, value: string): void | Promise<void>;
  /** Drops the text under a key, if any. */
  removeItem(key: string): void | Promise<void>;
  /** Every key kept, so expired drafts and a signed-out user's drafts can be found. */
  keys(): readonly string[] | Promise<readonly string[]>;
}
