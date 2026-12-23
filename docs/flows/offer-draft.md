# Offer the draft back

_Step 3 of 8 in the [reading order](../README.md#reading-order)._

When a record opens and a kept draft differs from it, `keepDraft` offers the draft. It never overwrites the record on
its own: the user decides.

## Flow

```mermaid
stateDiagram-v2
    [*] --> Opened: record ready
    Opened --> Offered: a kept draft differs from the record
    Opened --> Editing: no draft, or one equal to the record
    Offered --> Editing: restore() puts the draft in the state
    Offered --> Editing: discard() removes the draft
    Offered --> Editing: the user edits (the edit replaces the draft)
    Editing --> Editing: edits are kept after each pause
    Editing --> Saved: saved() after a successful save
    Saved --> Editing: the next edit
```

## The handle

`keepDraft` returns a `DraftHandle`:

| Member      | What it does                                                                                      |
| ----------- | ------------------------------------------------------------------------------------------------- |
| `offered`   | A signal: the kept draft (`value`, `savedAt`) while one is offered, otherwise null.               |
| `restore()` | Puts the offered draft into the state. The draft stays kept, since it now holds the user's edits. |
| `discard()` | Removes the offered draft from storage and stops offering it. The state is unchanged.             |
| `saved()`   | Call after a successful save: drops the draft and makes the current state the new baseline.       |

## Nothing is offered when

- the draft equals the record (the user's edits were saved after all, or undone);
- the draft is older than the kept days: it is removed instead;
- the stored entry is broken (not JSON, or not a draft): it is removed;
- the scope or the record is missing, or `ready` is false.

## An edit replaces the offer

If the user starts typing instead of choosing, the edit is newer than the draft. The offer disappears and the next
pause writes the new edits over the old draft.

## Showing the offer

The package draws nothing. Show the offer in your own banner, toast or dialog, in the user's language:

```html
@if (draft.offered(); as kept) {
<app-banner>
  Unsaved changes from {{ kept.savedAt | date: 'short' }}.
  <button (click)="draft.restore()">Restore</button>
  <button (click)="draft.discard()">Discard</button>
</app-banner>
}
```

---

Previous: [Keep a draft](keep-draft.md) · Next: [Reactive forms](reactive-forms.md)
