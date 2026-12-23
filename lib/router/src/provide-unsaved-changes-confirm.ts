import { type EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';
import type { Observable } from 'rxjs';
import { UNSAVED_CHANGES_CONFIRM } from './unsaved-changes-confirm';

/**
 * Sets how {@link confirmLeavingUnsaved} asks the user, such as your own dialog in the user's language. The function
 * runs in an injection context and returns true to leave.
 *
 * @example
 * ```ts
 * provideUnsavedChangesConfirm(() => inject(Dialogs).confirm($localize`Leave without saving?`));
 * ```
 */
export function provideUnsavedChangesConfirm(
  confirm: () => boolean | Promise<boolean> | Observable<boolean>,
): EnvironmentProviders {
  return makeEnvironmentProviders([{ provide: UNSAVED_CHANGES_CONFIRM, useValue: confirm }]);
}
