import { DOCUMENT, inject } from '@angular/core';
import type { DraftStorage } from './draft-storage';
import { webDraftStorage } from './web-draft-storage';

/**
 * The tab's session storage, the default: drafts survive a reload and a lost session, and end when the tab closes.
 * Each tab keeps its own. Call it in an injection context, such as the `storage` option; null without a browser.
 */
export function sessionDraftStorage(): DraftStorage | null {
  const storage = inject(DOCUMENT).defaultView?.sessionStorage;
  return storage ? webDraftStorage(storage) : null;
}
