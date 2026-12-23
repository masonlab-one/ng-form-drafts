# Keep a draft

_Step 2 of 8 in the [reading order](../README.md#reading-order)._

`keepDraft(state, options)` watches a form's state and keeps the user's edits in web storage. Call it in an injection
context, such as a component's field initializer; it stops with that component.

## Flow

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant P as Page
    participant K as keepDraft
    participant S as Storage

    P->>K: keepDraft(model, { key, recordId, ready })
    K->>K: waits until scope, record and ready are all set
    K->>S: read the kept draft for this key
    K->>K: baseline = the state now
    U->>P: types
    P->>K: the state changes
    K->>K: restart the pause (800 ms)
    U->>P: pauses
    alt dirty (changed since the baseline, or your dirty())
        K->>S: write { at, value }
    else edits undone
        K->>S: remove the draft
    end
    U->>P: leaves the page
    P->>K: destroyed
    K->>S: writes a pending edit at once
```

## Keys

Each draft lives under one key: `<prefix>:<scope>:<form key>:<record>`, each part URI-encoded, such as
`form-draft:user-1%3Aorg-7:customer:42`. Nothing is read or written while any of these is missing:

| Part     | From                             | Missing when                                  |
| -------- | -------------------------------- | --------------------------------------------- |
| prefix   | `provideFormDrafts({ prefix })`  | never (`form-draft` by default)               |
| scope    | `provideFormDrafts({ scope })`   | it returns null, undefined or an empty string |
| form key | `keepDraft(state, { key })`      | never                                         |
| record   | `keepDraft(state, { recordId })` | it returns undefined (not known yet)          |

Leave `recordId` out for a form with a single record, such as the user's profile: the record part is then `-`.
Return null for a new record not saved yet: its draft is kept under `new`, so a half-filled create form survives a
reload too.

When the record changes, a pending edit is written under the old key first, then the new key is read. So moving from
customer 42 to customer 43 on the same component keeps 42's edits and offers 43's draft.

A page keeps to the scope it opened in. After a switch of user or organization it writes its pending edit under the
old scope and then keeps and offers nothing: the form still holds the old organization's record, and its edits must
not land in the new organization's draft. Signing back in to the same scope picks up again.

## Secrets are never kept

Before anything is written, fields whose name contains `password`, `secret` or `token` (any case) are left out at
every depth, and so are the fields named in `exclude`:

```ts
keepFormDraft(this.form, { key: 'payment', exclude: ['cardNumber', 'cvc'] });
```

Restoring a draft of an object merges it into the current value, so those fields keep what the form holds.

## Ready

A record loads after the page opens. Until it has, the state holds an empty form, and comparing a draft with it would
offer every draft. Pass `ready: () => this.customer.hasValue()` and the package waits: the state as it is when `ready`
turns true is the baseline, and the kept draft is looked up then. While `ready` is false, nothing is written.

## Dirty

By default, the state is worth keeping when its JSON differs from the baseline. So typing a letter and deleting it
removes the draft again. Pass `dirty` to use your form's own flag instead; `keepFormDraft` does that for Signal Forms.

## The pause and the last edit

A draft is written `debounceMs` after the last change (800 ms by default, set per app or per form). When the page is
destroyed first, by navigation or a closed dialog, the pending edit is written at once. A reload of the tab gives no
such chance: at most the last pause's worth of typing is lost.

## Values

Drafts are stored as JSON. Values JSON can't hold come back changed: a `Date` comes back as a string, a `Map` as `{}`.
Pass `revive` to rebuild them:

```ts
keepDraft(this.model, {
  key: 'invoice',
  revive: (value) => {
    const invoice = value as Invoice;
    return { ...invoice, due: new Date(invoice.due) };
  },
});
```

## When storage refuses

A private window, a full quota or a sandboxed frame can make storage throw. The package catches it and keeps nothing;
the form goes on working. On the server (SSR) there is no storage, so nothing is kept or offered.

---

Previous: [Getting started](../getting-started.md) · Next: [Offer the draft back](offer-draft.md)
