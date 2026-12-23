# Storage, sign-out and expiry

_Step 6 of 8 in the [reading order](../README.md#reading-order)._

Where drafts live, and how they are cleared. Drafts hold what users typed: they should not outlive their use or reach
the next person on a shared computer.

## Flow

```mermaid
flowchart LR
    B["App starts"] -->|provideFormDrafts| PE["purgeExpired():<br/>drop drafts older than days"]
    O["Record opens"] -->|read| X{"Older than days,<br/>or broken?"}
    X -->|yes| RM["Removed"]
    X -->|no| OF["Offered"]
    SO["Sign-out"] -->|"injectFormDrafts().clearAll()"| ALL["Every key with the prefix removed"]
```

## On sign-out

```ts
private readonly drafts = injectFormDrafts();

async signOut(): Promise<void> {
  await this.drafts.clearAll(); // settles once the storage has dropped them; never rejects
  // then end the session
}
```

`clearAll` removes every key that starts with your prefix, for every scope, in the configured storage. Other keys in
storage are left alone.

## Expiry

A draft older than `days` (7 by default) is never offered: it is removed when it is read, and every expired draft is
removed when the application starts. Call `injectFormDrafts().purgeExpired()` yourself to sweep at other times.

## Choose the storage

| Storage                   | Set with                                                          | Kept until         | Fits                                                                                              |
| ------------------------- | ----------------------------------------------------------------- | ------------------ | ------------------------------------------------------------------------------------------------- |
| Session storage (default) | `sessionDraftStorage`                                             | The tab closes     | Most forms: a reload or a crash keeps the edits, a closed tab forgets them. Each tab has its own. |
| Local storage             | `localDraftStorage`                                               | Expiry or sign-out | Long forms people come back to the next day. Every tab shares it; a few megabytes per site.       |
| IndexedDB                 | `indexedDbDraftStorage` from `@masonlab/ng-form-drafts/indexeddb` | Expiry or sign-out | Big forms and many drafts: far more room, and reads and writes off the main thread.               |
| Memory                    | `memoryDraftStorage`                                              | A reload           | Tests, and devices where nothing may be written to disk.                                          |
| Your own                  | a `DraftStorage`                                                  | You decide         | A server, an encrypted store, an SQLite database the app already has.                             |

```ts
import { localDraftStorage, provideFormDrafts } from '@masonlab/ng-form-drafts';

provideFormDrafts({ scope, storage: localDraftStorage });
```

```ts
import { indexedDbDraftStorage } from '@masonlab/ng-form-drafts/indexeddb';

const drafts = indexedDbDraftStorage(); // database `form-drafts`, store `drafts`; both can be renamed
provideFormDrafts({ scope, storage: () => drafts });
```

A browser `Storage` still works as it is: `storage: () => localStorage`. Whatever lasts past the tab makes expiry and
`clearAll` on sign-out matter more. See
[SECURITY.md](https://github.com/masonlab-one/ng-form-drafts/blob/main/SECURITY.md).

### Asynchronous storage

IndexedDB, and any storage whose methods return promises, answers a moment after the form opens. The draft is offered
then, if the form is still on the same record and the user has not typed yet: an edit made first wins, and replaces
the kept draft after the pause. Use `offered()` as you would with session storage; nothing else changes.

```mermaid
sequenceDiagram
    autonumber
    participant F as Form
    participant K as keepDraft
    participant S as IndexedDB
    F->>K: record 42 opens
    K->>S: getItem(key)
    Note over F,K: offered() is null meanwhile
    S-->>K: the kept draft
    alt no edit yet, same record
        K->>F: offered() = draft
    else the user typed first
        K->>K: ignore it, keep the edit after the pause
    end
```

### Your own storage

A `DraftStorage` has four methods, each answering at once or with a promise: `getItem`, `setItem`, `removeItem` and
`keys`. A method that throws or rejects keeps nothing; the form goes on. An app that already runs SQLite in the
browser (`@sqlite.org/sqlite-wasm`) can keep drafts in a table of its database. An example, with `db` as that app's
own async wrapper:

```ts
import type { DraftStorage } from '@masonlab/ng-form-drafts';

// Table: CREATE TABLE IF NOT EXISTS form_drafts (key TEXT PRIMARY KEY, value TEXT NOT NULL)
export function sqliteDraftStorage(db: {
  query(sql: string, params?: unknown[]): Promise<Record<string, unknown>[]>;
}): DraftStorage {
  return {
    getItem: async (key) =>
      ((await db.query('SELECT value FROM form_drafts WHERE key = ?', [key]))[0]?.['value'] as string) ?? null,
    setItem: async (key, value) => {
      await db.query('INSERT OR REPLACE INTO form_drafts (key, value) VALUES (?, ?)', [key, value]);
    },
    removeItem: async (key) => {
      await db.query('DELETE FROM form_drafts WHERE key = ?', [key]);
    },
    keys: async () => (await db.query('SELECT key FROM form_drafts')).map((row) => row['key'] as string),
  };
}
```

SQLite is not built in: its WebAssembly download is far larger than this package, and saving to disk needs a worker.
For drafts alone, IndexedDB does the same job with nothing to download.

---

Previous: [Ask before leaving](leave-guard.md) · Next: [API reference](../reference.md)
