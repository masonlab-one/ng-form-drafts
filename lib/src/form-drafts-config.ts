import { InjectionToken } from '@angular/core';
import type { FormDraftsOptions } from './form-drafts-options';

/** The application's draft options, as {@link provideFormDrafts} registers them. */
export const FORM_DRAFTS_CONFIG = new InjectionToken<FormDraftsOptions>('FORM_DRAFTS_CONFIG');
