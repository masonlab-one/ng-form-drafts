import type { Signal, WritableSignal } from '@angular/core';

/**
 * The members of a Signal Forms root field that a draft needs. `form()` of a form made with `form(model)` from
 * `@angular/forms/signals` has them; so can any other form model.
 */
export interface FormRootState<T> {
  /** The form's whole value. */
  readonly value: WritableSignal<T>;
  /** Whether the user has changed the form. */
  readonly dirty: Signal<boolean>;
  /** Marks the form changed, so its Save button and the leave guard see a restored draft as an edit. */
  markAsDirty(): void;
}
