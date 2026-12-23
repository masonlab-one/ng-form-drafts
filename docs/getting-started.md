# Getting started

_Step 1 of 8 in the [reading order](README.md#reading-order)._

This page takes an Angular app from install to a form whose edits survive a reload, and links each step to the page
that explains it in depth.

## Requirements

- Angular 20, 21 or 22, with RxJS 7.4 or later. Signal Forms need Angular 21 or later.
- `@angular/forms` only for the reactive forms entry point, `@angular/router` only for the guard.

## The journey

```mermaid
flowchart LR
    S1["1. Install"] --> S2["2. Provide a scope"]
    S2 --> S3["3. Keep the form's draft"]
    S3 --> S4["4. Offer it back"]
    S4 --> S5["5. Ask before leaving"]
    S5 --> S6["6. Clear on sign-out"]
```

## 1. Install

```bash
npm install @masonlab/ng-form-drafts
```

## 2. Provide a scope

The scope says whose drafts these are. It runs in the application's injection context, so it can read your session.

```ts
// app.config.ts
provideFormDrafts({
  scope: () => {
    const user = inject(Session).user();
    return user ? `${user.id}:${user.organizationId}` : null;
  },
});
```

While it returns null (before sign-in), nothing is kept or offered. See [Keep a draft](flows/keep-draft.md#keys).

## 3. Keep the form's draft

```ts
export class CustomerPage {
  readonly id = input.required<string>();
  readonly customer = httpResource<Customer>(() => `/api/customers/${this.id()}`);
  readonly model = linkedSignal(() => this.customer.value() ?? emptyCustomer);
  readonly form = form(this.model);

  readonly draft = keepFormDraft(this.form, {
    key: 'customer',
    recordId: () => this.id(),
    ready: () => this.customer.hasValue(),
  });
}
```

Edits are written after the user pauses typing and when the page is destroyed. See
[Keep a draft](flows/keep-draft.md). Using reactive forms? See [Reactive forms](flows/reactive-forms.md).

## 4. Offer it back

```html
@if (draft.offered(); as kept) {
<p>
  Unsaved changes from {{ kept.savedAt | date: 'short' }}.
  <button (click)="draft.restore()">Restore</button>
  <button (click)="draft.discard()">Discard</button>
</p>
}
```

After a successful save, call `this.draft.saved()`. See [Offer the draft back](flows/offer-draft.md).

## 5. Ask before leaving

```ts
{ path: 'customers/:id', component: CustomerPage, canDeactivate: [confirmLeavingUnsaved] }
```

The page implements `HoldsUnsavedChanges` and calls `warnBeforeUnload` for reloads and closed tabs. See
[Ask before leaving](flows/leave-guard.md).

## 6. Clear on sign-out

```ts
private readonly drafts = injectFormDrafts();

signOut(): void {
  this.drafts.clearAll();
}
```

See [Sign-out and expiry](flows/clean-up.md).

---

Next: [Keep a draft](flows/keep-draft.md)
