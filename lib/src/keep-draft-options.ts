/** Options for one draft, given to {@link keepDraft}. */
export interface KeepDraftOptions<T = unknown> {
  /** Names the form, such as `invoice-lines`. Together with the scope and the record it makes one draft. */
  readonly key: string;
  /**
   * The record being edited. Return null for a new record not saved yet: its draft is kept under `new`. Nothing is
   * kept or read while it returns undefined (the record is not known yet). Leave it out for a form that has one
   * record, such as the user's own profile.
   */
  readonly recordId?: () => string | null | undefined;
  /**
   * Whether the record has loaded into the state. The state as it is when this turns true is the saved one that
   * edits are compared with, and the kept draft is looked up then. Leave it out when the state is ready as soon as
   * the record id is known.
   */
  readonly ready?: () => boolean;
  /** Whether the state holds edits worth keeping. By default, any change since the record loaded. */
  readonly dirty?: () => boolean;
  /**
   * Turns a kept value back into the state's type. Drafts are stored as JSON, so a `Date` comes back as a string
   * unless this rebuilds it. Leave it out for plain JSON state.
   */
  readonly revive?: (value: unknown) => T;
  /**
   * Fields never kept, at any depth, beside every field whose name says password, secret or token, which are never
   * kept either.
   */
  readonly exclude?: readonly string[];
  /** Overrides the application's pause before a draft is kept, in milliseconds. */
  readonly debounceMs?: number;
  /** Overrides how many days the application keeps a draft. */
  readonly days?: number;
}
