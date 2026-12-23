/**
 * How a draft reads and restores a state that is not a writable signal, such as a reactive form.
 *
 * @remarks
 * `get` must read signals, so a change of the state is seen. `controlDraftAccess` from `@masonlab/ng-form-drafts/forms` builds one for a reactive form
 * control or group.
 */
export interface DraftAccess<T> {
  /** Reads the current value. Reading signals here makes the draft follow the state. */
  readonly get: () => T;
  /** Puts a value back into the state when a draft is restored. */
  readonly set: (value: T) => void;
}
