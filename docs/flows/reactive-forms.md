# Reactive forms

_Step 4 of 8 in the [reading order](../README.md#reading-order)._

`keepDraft` keeps a `WritableSignal` directly. Any other state goes through a `DraftAccess`: a `get` that reads the
current value inside a reactive context, and a `set` that restores one. The forms entry point builds one for reactive
forms.

```ts
import { controlDraftAccess } from '@masonlab/ng-form-drafts/forms';

readonly form = new FormGroup({
  name: new FormControl(''),
  code: new FormControl({ value: '', disabled: true }),
});
readonly draft = keepDraft(controlDraftAccess(this.form), {
  key: 'customer',
  recordId: () => this.id(),
  dirty: () => this.form.dirty,
});
```

## Flow

```mermaid
flowchart LR
    VC["form.valueChanges"] --> TS["toSignal"]
    TS --> GET["get(): form.getRawValue()"]
    GET --> K["keepDraft"]
    K -->|restore| SET["set(value): form.setValue(value)<br/>then markAsDirty()"]
    SET --> F["FormGroup"]
```

- **Raw value:** disabled controls are kept too, so a restored draft fills the whole form.
- **Restored as an edit:** `restore()` marks the form dirty, so your save button and the leave guard see it.
- `controlDraftAccess` must be called in an injection context, like `keepDraft`.

## Any other state

Write your own `DraftAccess` for a store, a service or a component library's form model:

```ts
const access: DraftAccess<Filters> = {
  get: () => this.store.filters(), // read a signal, so changes are seen
  set: (value) => this.store.setFilters(value),
};
readonly draft = keepDraft(access, { key: 'report-filters' });
```

---

Previous: [Offer the draft back](offer-draft.md) · Next: [Ask before leaving](leave-guard.md)
