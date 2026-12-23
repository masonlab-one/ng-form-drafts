/** A routed page that knows whether it holds edits not saved yet. */
export interface HoldsUnsavedChanges {
  /** True while the page holds edits that leaving would lose. */
  hasUnsavedChanges(): boolean;
}
