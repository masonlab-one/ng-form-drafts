import { DOCUMENT, inject } from '@angular/core';
import type { DraftStorage } from './draft-storage';
import { webDraftStorage } from './web-draft-storage';

/**
 * The browser's local storage: drafts survive closing the browser, until they expire (the `days` option) or are
 * cleared, and every tab of the site shares them. Clear them on sign-out with `injectFormDrafts().clearAll()`. Call it
 * in an injection context, such as the `storage` option; null without a browser.
 */
export function localDraftStorage(): DraftStorage | null {
  const storage = inject(DOCUMENT).defaultView?.localStorage;
  return storage ? webDraftStorage(storage) : null;
}
