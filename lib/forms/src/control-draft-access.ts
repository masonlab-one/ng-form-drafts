import { type AbstractControl } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import type { DraftAccess } from '@masonlab/ng-form-drafts';

/**
 * Lets `keepDraft` follow a reactive form control, group or array. Call it in an injection context.
 *
 * @remarks
 * The draft is the control's raw value, disabled controls included. Restoring sets that value back and marks the
 * control dirty, so the form shows it holds unsaved edits.
 *
 * @example
 * ```ts
 * readonly form = new FormGroup({ name: new FormControl('') });
 * readonly draft = keepDraft(controlDraftAccess(this.form), { key: 'customer', recordId: () => this.id() });
 * ```
 */
export function controlDraftAccess<T>(control: AbstractControl<unknown, T>): DraftAccess<T> {
  const value = toSignal(control.valueChanges, { initialValue: control.getRawValue() });
  return {
    get: () => {
      value();
      return control.getRawValue() as T;
    },
    set: (next) => {
      control.setValue(next);
      control.markAsDirty();
    },
  };
}
