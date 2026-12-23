<p align="center"><img src="https://raw.githubusercontent.com/masonlab-one/ng-form-drafts/main/assets/logo.png" alt="MasonLab" width="96"></p>

# @masonlab/ng-form-drafts

[![CI](https://github.com/masonlab-one/ng-form-drafts/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/masonlab-one/ng-form-drafts/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/@masonlab/ng-form-drafts?label=npm)](https://www.npmjs.com/package/@masonlab/ng-form-drafts)
[![npm downloads](https://img.shields.io/npm/dm/@masonlab/ng-form-drafts?label=downloads)](https://www.npmjs.com/package/@masonlab/ng-form-drafts)
[![Angular](https://img.shields.io/badge/Angular-20%20%7C%2021%20%7C%2022-dd0031)](https://angular.dev/)
[![License: MIT OR Apache-2.0](https://img.shields.io/badge/license-MIT%20OR%20Apache--2.0-blue)](https://github.com/masonlab-one/ng-form-drafts#licence)
[![Docs](https://img.shields.io/badge/docs-docs.masonlab.one-2563EB)](https://docs.masonlab.one/packages/ng-form-drafts/)

Unsaved form edits that survive a reload, a crashed tab or a wrong click, for Angular apps with signals, Signal Forms
or reactive forms. Each draft belongs to one user, organization and record, so a shared computer or a second tab on
another invoice never sees the wrong draft. A route guard and a `beforeunload` warning ask before the edits are lost.

```ts
export class CustomerPage {
  readonly id = input.required<string>();
  readonly model = signal<Customer>(emptyCustomer);
  readonly form = form(this.model);

  // Keeps the form after each pause in typing; offers it back when this customer opens again.
  readonly draft = keepFormDraft(this.form, { key: 'customer', recordId: () => this.id() });
}
```

```html
@if (draft.offered(); as kept) {
<p>
  You have unsaved changes from {{ kept.savedAt | date: 'short' }}.
  <button (click)="draft.restore()">Restore</button>
  <button (click)="draft.discard()">Discard</button>
</p>
}
```

- **Signals first:** `keepFormDraft(form)` for Signal Forms, `keepDraft(signal)` for any signal state, and
  `controlDraftAccess(formGroup)` from the forms entry point for reactive forms.
- **Never keeps secrets:** fields named like a password, secret or token are left out at every depth, and so is
  anything you list in `exclude`. Restoring a draft leaves those fields as the form holds them.
- **The right draft for the right person:** drafts are keyed by your scope (the signed-in user and organization), the
  form and the record, and a new record's draft is kept too. A page keeps to the organization it opened in: after a
  switch it keeps and offers nothing, so one organization's edits never land in another's draft.
- **Offers, never overwrites:** a kept draft is offered with the time it was saved; the user restores or discards it.
  A draft equal to the record is not offered, and the next edit replaces an offered draft.
- **Saves at the right moments:** after the user pauses (800 ms by default), and at once when the page is destroyed.
  Undoing every edit removes the draft; `saved()` after a successful save drops it.
- **Cleans up after itself:** drafts expire after 7 days, expired ones are purged at start-up, and `clearAll()` on
  sign-out removes every draft the package wrote.
- **Asks before edits are lost:** `confirmLeavingUnsaved` for router navigation, with your own dialog if you provide
  one, and `warnBeforeUnload` for reloads and closed tabs.
- **Small and safe:** no dependencies besides Angular and RxJS, no decorators, zoneless and SSR friendly (nothing is
  kept where there is no storage), and storage that refuses a write never throws.

## Install

```bash
npm install @masonlab/ng-form-drafts
```

Works with Angular 20, 21 and 22. Signal Forms need Angular 21 or later; signals and reactive forms work on all three.

## Use

### 1. Provide a scope

```ts
// app.config.ts
import { provideFormDrafts } from '@masonlab/ng-form-drafts';

export const appConfig: ApplicationConfig = {
  providers: [
    provideFormDrafts({
      // Whose drafts these are. Nothing is kept while it returns null, such as before sign-in.
      scope: () => {
        const user = inject(Session).user();
        return user ? `${user.id}:${user.organizationId}` : null;
      },
    }),
  ],
};
```

`scope` runs in an injection context and is read as a signal, so a change of user or organization switches drafts.

### 2. Keep a form's draft

Signal Forms keep the form; it uses the form's own dirty state and marks the form dirty on restore:

```ts
readonly model = signal<Customer>(emptyCustomer);
readonly form = form(this.model);
readonly draft = keepFormDraft(this.form, {
  key: 'customer',
  recordId: () => this.id(), // null for a new customer, undefined while the id is not known
  ready: () => this.customer.hasValue(), // compare and offer only after the record has loaded
  exclude: ['iban'], // beside password, secret and token fields, which are never kept
});
```

Any other signal state uses `keepDraft(this.state, options)` the same way.

Reactive forms keep the form through `controlDraftAccess`, which reads the raw value (disabled controls too) and
restores the draft as a dirty edit:

```ts
import { controlDraftAccess } from '@masonlab/ng-form-drafts/forms';

readonly form = new FormGroup({ name: new FormControl(''), notes: new FormControl('') });
readonly draft = keepDraft(controlDraftAccess(this.form), { key: 'customer', recordId: () => this.id() });
```

### 3. Offer the draft back

`draft.offered()` is the kept draft, with its `value` and `savedAt`, or null. Show it however suits your app, then
call `draft.restore()` or `draft.discard()`. After the record saves, call `draft.saved()`.

### 4. Ask before edits are lost

```ts
// app.routes.ts
import { confirmLeavingUnsaved } from '@masonlab/ng-form-drafts/router';

{ path: 'customers/:id', component: CustomerPage, canDeactivate: [confirmLeavingUnsaved] }
```

```ts
export class CustomerPage implements HoldsUnsavedChanges {
  readonly unsaved = computed(() => this.form().dirty());
  hasUnsavedChanges = () => this.unsaved();
  constructor() {
    warnBeforeUnload(this.hasUnsavedChanges); // reloads and closed tabs
  }
}
```

The guard asks with the browser's `confirm` dialog by default. Give it your own dialog, in the user's language, with
`provideUnsavedChangesConfirm(() => inject(Dialogs).confirm($localize\`Leave without saving?\`))`.

### 5. Clear drafts on sign-out

```ts
readonly drafts = injectFormDrafts();

signOut(): void {
  this.drafts.clearAll(); // every draft this package wrote, for every user, in this browser tab
}
```

## Entry points

| Import                               | What it has                                                                                                | Needs             |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------- | ----------------- |
| `@masonlab/ng-form-drafts`           | `provideFormDrafts`, `keepFormDraft`, `keepDraft`, `injectFormDrafts`, `warnBeforeUnload`, storages, types | `@angular/core`   |
| `@masonlab/ng-form-drafts/forms`     | `controlDraftAccess` for reactive forms                                                                    | `@angular/forms`  |
| `@masonlab/ng-form-drafts/router`    | `confirmLeavingUnsaved`, `provideUnsavedChangesConfirm`, `HoldsUnsavedChanges`                             | `@angular/router` |
| `@masonlab/ng-form-drafts/indexeddb` | `indexedDbDraftStorage`                                                                                    | nothing           |

## Options

| Option       | Where               | Default            | What it does                                                         |
| ------------ | ------------------- | ------------------ | -------------------------------------------------------------------- |
| `scope`      | `provideFormDrafts` | required           | Whose drafts these are; nothing is kept while it returns null.       |
| `storage`    | `provideFormDrafts` | session storage    | Session, local, IndexedDB, memory, or your own `DraftStorage`.       |
| `debounceMs` | both                | `800`              | The pause in typing before a draft is kept.                          |
| `days`       | both                | `7`                | How long a draft is kept.                                            |
| `prefix`     | `provideFormDrafts` | `'form-draft'`     | The start of every storage key.                                      |
| `key`        | `keepDraft`         | required           | Names the form.                                                      |
| `recordId`   | `keepDraft`         | one record         | The record; null for a new one, undefined while it is not known.     |
| `exclude`    | `keepDraft`         | none               | Fields never kept, beside password, secret and token fields.         |
| `ready`      | `keepDraft`         | always             | Whether the record has loaded; drafts are compared and offered then. |
| `dirty`      | `keepDraft`         | changed since load | Whether the state holds edits worth keeping.                         |
| `revive`     | `keepDraft`         | as stored          | Rebuilds values JSON can't hold, such as a `Date`.                   |

## What is kept

Drafts are JSON in the browser's session storage by default, under keys like `form-draft:<scope>:<form>:<record>`,
each with the time it was saved. Session storage belongs to one tab and is cleared when the tab closes, but survives a
reload. Choose `localDraftStorage`, `indexedDbDraftStorage` (from `@masonlab/ng-form-drafts/indexeddb`),
`memoryDraftStorage` or your own `DraftStorage` to keep them elsewhere. Fields named like a password, secret or token
are never written; list other sensitive fields, such as card numbers, in `exclude`. See [SECURITY.md](https://github.com/masonlab-one/ng-form-drafts/blob/main/SECURITY.md).

## Docs

The [docs](https://docs.masonlab.one/packages/ng-form-drafts/) walk every flow with diagrams:
[getting started](https://github.com/masonlab-one/ng-form-drafts/blob/main/docs/getting-started.md),
[keeping a draft](https://github.com/masonlab-one/ng-form-drafts/blob/main/docs/flows/keep-draft.md),
[offering it back](https://github.com/masonlab-one/ng-form-drafts/blob/main/docs/flows/offer-draft.md),
[reactive forms](https://github.com/masonlab-one/ng-form-drafts/blob/main/docs/flows/reactive-forms.md),
[asking before leaving](https://github.com/masonlab-one/ng-form-drafts/blob/main/docs/flows/leave-guard.md),
[sign-out and expiry](https://github.com/masonlab-one/ng-form-drafts/blob/main/docs/flows/clean-up.md),
the [API reference](https://github.com/masonlab-one/ng-form-drafts/blob/main/docs/reference.md) and
[troubleshooting](https://github.com/masonlab-one/ng-form-drafts/blob/main/docs/troubleshooting.md).

## Contributing

Issues and pull requests are welcome. See
[CONTRIBUTING.md](https://github.com/masonlab-one/ng-form-drafts/blob/main/CONTRIBUTING.md) for the rules and how to
build and test, and [CHANGELOG.md](https://github.com/masonlab-one/ng-form-drafts/blob/main/CHANGELOG.md) for what
changed in each release.

## Licence

Licensed under either of [Apache License, Version 2.0](https://github.com/masonlab-one/ng-form-drafts/blob/main/LICENSE-APACHE)
or [MIT license](https://github.com/masonlab-one/ng-form-drafts/blob/main/LICENSE-MIT) at your option.
The MasonLab name and logo are not covered by these licences; see
[NOTICE](https://github.com/masonlab-one/ng-form-drafts/blob/main/NOTICE).
