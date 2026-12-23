/** The application's kept drafts as a whole, from {@link injectFormDrafts}. */
export interface FormDrafts {
  /**
   * Drops every draft in every scope. Call it on sign-out, so the next user of the browser finds none. Settles once
   * the storage has dropped them; it never rejects.
   */
  clearAll(): Promise<void>;
  /**
   * Drops the drafts older than the configured days. {@link provideFormDrafts} does this at start-up. Settles once
   * the storage has dropped them; it never rejects.
   */
  purgeExpired(): Promise<void>;
}
