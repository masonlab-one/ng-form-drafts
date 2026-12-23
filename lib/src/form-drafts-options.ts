import type { DraftStorage } from './draft-storage';

/** Options for every draft in the application, given to {@link provideFormDrafts}. */
export interface FormDraftsOptions {
  /**
   * Whose drafts these are, such as the signed-in user's id, with the organization's id when there is one. Drafts are
   * kept and read only while it returns a value, so a signed-out page keeps nothing. Read signals here: a change of
   * user or organization reads that scope's drafts instead. It runs in the application's injection context, so it
   * may call `inject`.
   */
  readonly scope: () => string | null | undefined;
  /**
   * Where drafts are kept: {@link sessionDraftStorage} (the default), {@link localDraftStorage},
   * {@link memoryDraftStorage}, IndexedDB from `@masonlab/ng-form-drafts/indexeddb`, your own {@link DraftStorage},
   * or a browser `Storage`. Nothing is kept without one. It runs once, in the application's injection context.
   */
  readonly storage?: () => DraftStorage | Storage | null | undefined;
  /** How long the user pauses before a draft is kept, in milliseconds. 800 by default. */
  readonly debounceMs?: number;
  /** How many days a draft is kept before it is dropped. 7 by default. */
  readonly days?: number;
  /** The start of every storage key the package writes. `form-draft` by default. */
  readonly prefix?: string;
}
