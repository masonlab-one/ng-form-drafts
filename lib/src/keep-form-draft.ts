import type { DraftHandle } from './draft-handle';
import type { FormRootState } from './form-root-state';
import type { KeepDraftOptions } from './keep-draft-options';
import { keepDraft } from './keep-draft';

/**
 * Keeps a Signal Forms form's unsaved edits as a draft: {@link keepDraft} with the form's value, its own dirty state,
 * and a restore that marks the form dirty. Call it in an injection context, such as a component's field initializer.
 *
 * @example
 * ```ts
 * readonly model = signal<Customer>(emptyCustomer);
 * readonly form = form(this.model);
 * readonly draft = keepFormDraft(this.form, { key: 'customer', recordId: () => this.id() });
 * ```
 */
export function keepFormDraft<T>(form: () => FormRootState<T>, options: KeepDraftOptions<T>): DraftHandle<T> {
  return keepDraft(
    {
      get: () => form().value(),
      set: (value) => {
        form().value.set(value);
        form().markAsDirty();
      },
    },
    { dirty: () => form().dirty(), ...options },
  );
}
