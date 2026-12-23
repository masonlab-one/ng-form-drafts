import { inject } from '@angular/core';
import { DraftStore } from './draft-store';
import type { FormDrafts } from './form-drafts';

/**
 * The application's kept drafts as a whole, such as to clear them all on sign-out. Call it in an injection context
 * and keep the result.
 *
 * @example
 * ```ts
 * private readonly drafts = injectFormDrafts();
 * signOut(): void {
 *   void this.drafts.clearAll();
 * }
 * ```
 */
export function injectFormDrafts(): FormDrafts {
  const store = inject(DraftStore.token);
  return {
    clearAll: () => store.clearAll(),
    purgeExpired: () => store.purgeExpired(),
  };
}
