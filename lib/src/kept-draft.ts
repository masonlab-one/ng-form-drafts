/** A draft kept in storage and offered back when its form opens again. */
export interface KeptDraft<T> {
  /** The unsaved value. */
  readonly value: T;
  /** When it was last kept. */
  readonly savedAt: Date;
}
