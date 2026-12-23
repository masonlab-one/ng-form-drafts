import type { Signal } from '@angular/core';
import type { KeptDraft } from './kept-draft';

/** One form's draft: what it offers back, and how the page answers. */
export interface DraftHandle<T> {
  /**
   * The draft found when the record opened, until the user restores or discards it, or edits the form, which keeps a
   * newer draft in its place. Null when there is nothing to offer.
   */
  readonly offered: Signal<KeptDraft<T> | null>;
  /** Puts the offered draft back into the state. The draft stays kept until the form is saved. */
  restore(): void;
  /** Drops the offered draft and keeps the state as it is. */
  discard(): void;
  /** Call after a successful save: drops the kept draft and treats the current state as the saved one. */
  saved(): void;
}
