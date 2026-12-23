import { type EnvironmentProviders, makeEnvironmentProviders, provideEnvironmentInitializer } from '@angular/core';
import { FORM_DRAFTS_CONFIG } from './form-drafts-config';
import type { FormDraftsOptions } from './form-drafts-options';
import { injectFormDrafts } from './inject-form-drafts';

/**
 * Sets up drafts for the application: whose drafts they are, where they are kept and for how long. Drafts older than
 * the kept days are dropped at start-up.
 *
 * @example
 * ```ts
 * bootstrapApplication(App, {
 *   providers: [provideFormDrafts({ scope: () => inject(Session).userId() })],
 * });
 * ```
 */
export function provideFormDrafts(options: FormDraftsOptions): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: FORM_DRAFTS_CONFIG, useValue: options },
    provideEnvironmentInitializer(() => {
      void injectFormDrafts().purgeExpired();
    }),
  ]);
}
