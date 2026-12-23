# API reference

_Step 7 of 8 in the [reading order](README.md#reading-order)._

Every export of the package. It has four entry points, so an app pulls in `@angular/forms`, `@angular/router` or the
IndexedDB code only when it uses them.

```mermaid
flowchart LR
    subgraph Main["@masonlab/ng-form-drafts"]
        PFD["provideFormDrafts"]
        KD["keepDraft"]
        KFD["keepFormDraft"]
        IFD["injectFormDrafts"]
        WBU["warnBeforeUnload"]
        ST["sessionDraftStorage, localDraftStorage,<br/>memoryDraftStorage, webDraftStorage"]
        T["DraftAccess, DraftHandle, DraftStorage, KeptDraft,<br/>FormDrafts, FormDraftsOptions, KeepDraftOptions"]
    end
    subgraph IDB["@masonlab/ng-form-drafts/indexeddb"]
        IDS["indexedDbDraftStorage"]
    end
    subgraph Forms["@masonlab/ng-form-drafts/forms"]
        CDA["controlDraftAccess"]
    end
    subgraph Router["@masonlab/ng-form-drafts/router"]
        CLU["confirmLeavingUnsaved"]
        PUC["provideUnsavedChangesConfirm"]
        HUC["HoldsUnsavedChanges"]
    end
    CDA -->|DraftAccess| KD
    KFD --> KD
    PFD --> KD
    PFD --> IFD
    ST -->|DraftStorage| PFD
    IDS -->|DraftStorage| PFD
```

## `@masonlab/ng-form-drafts`

### `provideFormDrafts(options: FormDraftsOptions): EnvironmentProviders`

Sets up drafts for the application and purges expired drafts at start-up. Required by `keepDraft`.

| Option       | Type                                                 | Default         | Meaning                                                            |
| ------------ | ---------------------------------------------------- | --------------- | ------------------------------------------------------------------ |
| `scope`      | `() => string \| null \| undefined`                  | required        | Whose drafts these are. Read as a signal, in an injection context. |
| `storage`    | `() => DraftStorage \| Storage \| null \| undefined` | session storage | Where drafts live. Runs once, in an injection context.             |
| `debounceMs` | `number`                                             | `800`           | The pause in typing before a draft is written.                     |
| `days`       | `number`                                             | `7`             | How long a draft is kept.                                          |
| `prefix`     | `string`                                             | `'form-draft'`  | The start of every storage key.                                    |

### `keepDraft<T>(state: WritableSignal<T> | DraftAccess<T>, options: KeepDraftOptions<T>): DraftHandle<T>`

Keeps the state's edits as a draft and offers a kept draft back. Call in an injection context. Throws when
`provideFormDrafts` is missing.

| Option       | Type                                | Default            | Meaning                                                      |
| ------------ | ----------------------------------- | ------------------ | ------------------------------------------------------------ |
| `key`        | `string`                            | required           | Names the form.                                              |
| `recordId`   | `() => string \| null \| undefined` | one record (`-`)   | The record; null is a new one, undefined keeps nothing.      |
| `exclude`    | `readonly string[]`                 | none               | Fields never kept, beside password, secret and token fields. |
| `ready`      | `() => boolean`                     | `true`             | Whether the record has loaded. Read as a signal.             |
| `dirty`      | `() => boolean`                     | changed since load | Whether the state is worth keeping. Read as a signal.        |
| `revive`     | `(value: unknown) => T`             | as stored          | Rebuilds a kept value.                                       |
| `debounceMs` | `number`                            | the app's          | Overrides the app's pause for this form.                     |
| `days`       | `number`                            | the app's          | Overrides the app's expiry for this form.                    |

### `keepFormDraft<T>(form: () => FormRootState<T>, options: KeepDraftOptions<T>): DraftHandle<T>`

`keepDraft` for a Signal Forms form (`form(model)`): keeps `form().value`, uses `form().dirty()` unless you pass
`dirty`, and marks the form dirty on restore. `FormRootState<T>` is `value`, `dirty` and `markAsDirty()`.

### `DraftHandle<T>`

| Member                                  | Meaning                                                  |
| --------------------------------------- | -------------------------------------------------------- |
| `offered: Signal<KeptDraft<T> \| null>` | The offered draft, or null.                              |
| `restore(): void`                       | Puts the offered draft into the state.                   |
| `discard(): void`                       | Removes the offered draft.                               |
| `saved(): void`                         | Drops the draft; the current state becomes the baseline. |

### `KeptDraft<T>`

`value: T` and `savedAt: Date`.

### `DraftAccess<T>`

`get: () => T` (read inside a reactive context, so changes are seen) and `set: (value: T) => void`.

### `injectFormDrafts(): FormDrafts`

Call in an injection context. `clearAll()` removes every draft with the prefix, in every scope; `purgeExpired()`
removes drafts older than `days`.

### `warnBeforeUnload(hasChanges: () => boolean): void`

Shows the browser's leave-page warning on reload or close while `hasChanges()` is true. Call in an injection context;
stops with it.

### Storage

| Export                     | What it is                                                                                                                                  |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `DraftStorage`             | `getItem(key)`, `setItem(key, value)`, `removeItem(key)`, `keys()`; each returns at once or a promise. Throwing or rejecting keeps nothing. |
| `sessionDraftStorage()`    | The tab's session storage (the default). Call in an injection context; null without a browser.                                              |
| `localDraftStorage()`      | The browser's local storage. Call in an injection context; null without a browser.                                                          |
| `memoryDraftStorage()`     | A new in-memory store; lost on reload.                                                                                                      |
| `webDraftStorage(storage)` | Any browser `Storage` as a `DraftStorage`.                                                                                                  |

`injectFormDrafts()` returns `clearAll(): Promise<void>` and `purgeExpired(): Promise<void>`; both settle once the
storage is done and never reject.

## `@masonlab/ng-form-drafts/indexeddb`

### `indexedDbDraftStorage(options?: IndexedDbDraftStorageOptions): DraftStorage`

Keeps drafts in IndexedDB. Opens the database on first use; without IndexedDB every call rejects, so nothing is kept.

| Option         | Default         | Meaning                     |
| -------------- | --------------- | --------------------------- |
| `databaseName` | `'form-drafts'` | The database's name.        |
| `storeName`    | `'drafts'`      | The object store inside it. |

## `@masonlab/ng-form-drafts/forms`

### `controlDraftAccess<T>(control: AbstractControl<unknown, T>): DraftAccess<T>`

Reads the control's raw value (disabled controls included) and restores with `setValue` plus `markAsDirty`. Call in an
injection context.

## `@masonlab/ng-form-drafts/router`

### `confirmLeavingUnsaved: CanDeactivateFn<HoldsUnsavedChanges>`

Asks before leaving a page whose `hasUnsavedChanges()` is true. A change of the query or fragment alone passes.

### `HoldsUnsavedChanges`

`hasUnsavedChanges(): boolean`.

### `provideUnsavedChangesConfirm(confirm): EnvironmentProviders`

`confirm: () => boolean | Promise<boolean> | Observable<boolean>`, run in an injection context; true leaves. Without
it, the guard uses `window.confirm` with an English message.

## Behaviour you can rely on

- Storage errors never throw; nothing is kept instead.
- Nothing is read or written without a scope, while the record is undefined, or while `ready` is false.
- Fields named like a password, secret or token, and those in `exclude`, are never written.
- A handle keeps to the scope it opened in; after a switch it keeps and offers nothing.
- A draft equal to the record is never offered. An expired or broken entry is removed when read.
- A pending edit is written when the component is destroyed, and before the key changes.
- Keys are `<prefix>:<scope>:<key>:<record>`, each part URI-encoded.

---

Previous: [Storage, sign-out and expiry](flows/clean-up.md) · Next: [Troubleshooting and FAQ](troubleshooting.md)
