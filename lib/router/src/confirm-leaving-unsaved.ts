import { DOCUMENT, inject } from '@angular/core';
import type { CanDeactivateFn } from '@angular/router';
import type { HoldsUnsavedChanges } from './holds-unsaved-changes';
import { UNSAVED_CHANGES_CONFIRM } from './unsaved-changes-confirm';

const MESSAGE = 'You have unsaved changes. Leave this page and lose them?';

const pathOf = (url: string): string => url.split(/[?#]/, 1)[0] ?? url;

/**
 * Asks before leaving a page that holds unsaved changes. Leaving anyway destroys the page with its edits; nothing
 * stored is touched. A change of the query or fragment alone, such as another tab of the same page, is not a leave.
 *
 * @example
 * ```ts
 * { path: 'customers/:id', component: CustomerPage, canDeactivate: [confirmLeavingUnsaved] }
 * ```
 */
export const confirmLeavingUnsaved: CanDeactivateFn<HoldsUnsavedChanges> = (component, _route, current, next) => {
  if (!component.hasUnsavedChanges() || pathOf(current.url) === pathOf(next.url)) {
    return true;
  }
  const confirm = inject(UNSAVED_CHANGES_CONFIRM, { optional: true });
  if (confirm) {
    return confirm();
  }
  return inject(DOCUMENT).defaultView?.confirm(MESSAGE) ?? true;
};
