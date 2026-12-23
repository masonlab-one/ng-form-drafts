# @masonlab/ng-form-drafts documentation

How the package works, from first install to every flow inside it. New here? Go to
[Getting started](getting-started.md). The project [README](https://github.com/masonlab-one/ng-form-drafts#readme)
has the short pitch and quick reference.

## Reading order

Every page ends with links to the previous and next page in this order.

| Step | Page                                              | What it covers                                                                  |
| ---- | ------------------------------------------------- | ------------------------------------------------------------------------------- |
| 1    | [Getting started](getting-started.md)             | Start here: install to a form whose edits survive a reload, one step at a time. |
| 2    | [Keep a draft](flows/keep-draft.md)               | `keepDraft`: keys, the pause, `ready`, `dirty`, and when a draft is written.    |
| 3    | [Offer the draft back](flows/offer-draft.md)      | `offered`, `restore`, `discard`, `saved`, and when nothing is offered.          |
| 4    | [Reactive forms](flows/reactive-forms.md)         | `controlDraftAccess`: keeping a `FormGroup` or any state that is not a signal.  |
| 5    | [Ask before leaving](flows/leave-guard.md)        | `confirmLeavingUnsaved`, your own dialog, and `warnBeforeUnload`.               |
| 6    | [Storage, sign-out and expiry](flows/clean-up.md) | Session, local, IndexedDB, memory or your own storage; `clearAll`, expiry.      |
| 7    | [API reference](reference.md)                     | Every export, option and default in one place.                                  |
| 8    | [Troubleshooting and FAQ](troubleshooting.md)     | Fixes for the problems people hit first.                                        |

## Terms

- **Draft:** the edits of one form for one record, kept in the chosen storage with the time they were saved.
- **Scope:** whose drafts these are, usually the signed-in user's id and the organization's id. Set once in
  `provideFormDrafts`.
- **Key:** names the form, such as `customer` or `invoice-lines`.
- **Record:** the item being edited, such as customer 42. A form with one record (the user's own profile) has none.
- **State:** what is kept: a `WritableSignal` (signals, Signal Forms' model) or a `DraftAccess` (reactive forms, any
  other store).
- **Baseline:** the state as it was when the record loaded. Edits are compared with it.
- **Offered draft:** a kept draft that differs from the record, waiting for the user to restore or discard it.
