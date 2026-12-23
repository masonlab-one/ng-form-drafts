# Ask before leaving

_Step 5 of 8 in the [reading order](../README.md#reading-order)._

Drafts bring edits back; these two helpers stop them being lost in the first place.

## Router navigation: `confirmLeavingUnsaved`

```ts
// app.routes.ts
import { confirmLeavingUnsaved } from '@masonlab/ng-form-drafts/router';

{ path: 'customers/:id', component: CustomerPage, canDeactivate: [confirmLeavingUnsaved] }
```

The routed component implements `HoldsUnsavedChanges`:

```ts
export class CustomerPage implements HoldsUnsavedChanges {
  hasUnsavedChanges(): boolean {
    return this.form().dirty();
  }
}
```

```mermaid
flowchart TD
    N["Navigation away from the page"] --> H{"hasUnsavedChanges()?"}
    H -->|no| L["Leave"]
    H -->|yes| P{"Same path?<br/>(only the query or fragment changes)"}
    P -->|yes| L
    P -->|no| C{"provideUnsavedChangesConfirm given?"}
    C -->|yes| A["Your dialog: true leaves"]
    C -->|no| W["window.confirm, in English"]
    A --> R["Leave or stay"]
    W --> R
```

Leaving destroys the page, which writes its pending draft, so the edits can still be offered when the user comes back.

### Your own dialog

The browser's dialog speaks English and can't be styled. Provide your own; the function runs in an injection context
and returns a boolean, a promise or an observable:

```ts
provideUnsavedChangesConfirm(() => inject(Dialogs).confirm($localize`Leave without saving?`));
```

## Reloads and closed tabs: `warnBeforeUnload`

The router never sees a reload, a closed tab or a typed address. `warnBeforeUnload(hasChanges)` asks the browser to
show its own leave-page warning while `hasChanges()` is true. Call it in an injection context; it stops with the
component.

```ts
constructor() {
  warnBeforeUnload(() => this.form().dirty());
}
```

Browsers show their own fixed text for this warning; no app can change it.

---

Previous: [Reactive forms](reactive-forms.md) · Next: [Storage, sign-out and expiry](clean-up.md)
