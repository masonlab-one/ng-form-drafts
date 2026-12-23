# Troubleshooting and FAQ

_Step 8 of 8 in the [reading order](README.md#reading-order)._

## `keepDraft() needs provideFormDrafts()`

Add `provideFormDrafts({ scope })` to the application providers (or the route's providers). See
[Getting started](getting-started.md#2-provide-a-scope).

## `NG0203: inject() must be called from an injection context`

`keepDraft`, `injectFormDrafts`, `warnBeforeUnload` and `controlDraftAccess` must run where `inject` works: a field
initializer or constructor of a component, directive or service, or inside `runInInjectionContext`.

## Nothing is kept

Check, in order: `scope` returns a value (signed in?), `recordId` is not undefined, the user or organization has
not changed since the page opened, `ready` is true, and the state is
dirty after your edit. On the server and in some sandboxed frames there is no storage, so nothing is kept by design.
See [Keep a draft](flows/keep-draft.md#keys).

## Every draft is offered the moment the page opens

The record had not loaded yet, so the empty form differed from every draft. Pass `ready`, such as
`() => this.customer.hasValue()`. See [Keep a draft](flows/keep-draft.md#ready).

## A restored date is a string

Drafts are JSON. Pass `revive` to rebuild dates and other non-JSON values. See
[Keep a draft](flows/keep-draft.md#values).

## The guard asks in English

Provide your own dialog with `provideUnsavedChangesConfirm`. The reload warning from `warnBeforeUnload` always uses
the browser's own text. See [Ask before leaving](flows/leave-guard.md).

## The draft is gone after closing the tab

Session storage, the default, ends with the tab. Choose `localDraftStorage` or IndexedDB to keep drafts across tabs
and restarts. See [Storage, sign-out and expiry](flows/clean-up.md#choose-the-storage).

## Does it work with Signal Forms?

Yes: `keepFormDraft(this.form, options)`. Signal Forms need Angular 21 or later.

## A field is missing from the restored draft

Fields named like a password, secret or token, and those in `exclude`, are never kept, so a restore leaves them as the
form holds them. Rename a field that only looks like a secret (such as `tokenCount`), or keep it in another state.

## Does it work with zoneless apps and SSR?

Yes. It uses signals and effects only, and does nothing where there is no storage.

## With IndexedDB the draft appears a moment late

IndexedDB answers asynchronously, so `offered()` is null for a moment after the form opens. If the user types in that
moment, their edit wins and the old draft is not offered. See
[Asynchronous storage](flows/clean-up.md#asynchronous-storage).

---

Previous: [API reference](reference.md) · Back to the [reading order](README.md#reading-order)
