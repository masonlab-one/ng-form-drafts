import { InjectionToken } from '@angular/core';
import type { Observable } from 'rxjs';

/**
 * Asks the user whether to leave a page with unsaved changes: true leaves. Set it with
 * {@link provideUnsavedChangesConfirm}; without one, the browser's `confirm` dialog asks in English.
 */
export const UNSAVED_CHANGES_CONFIRM = new InjectionToken<() => boolean | Promise<boolean> | Observable<boolean>>(
  'UNSAVED_CHANGES_CONFIRM',
);
