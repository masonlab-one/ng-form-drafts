# Changelog

All notable changes to this project are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html). Before 1.0.0, a minor version may change the public API.

## [Unreleased]

## [0.1.0] - 2026-12-23

### Added

- `provideFormDrafts`: one scope (user and organization), storage, pause, expiry and key prefix for every draft.
- `keepDraft`: keeps a `WritableSignal` (signals and Signal Forms) or any `DraftAccess` as a draft per scope, form and
  record; writes after a pause and when the page is destroyed; offers the kept draft back with `restore`, `discard`
  and `saved`; `ready`, `dirty` and `revive` options.
- `keepFormDraft`: `keepDraft` for Signal Forms, with the form's own dirty state and a restore that marks it dirty.
- Fields named like a password, secret or token are never kept, nor those in `exclude`; a restore merges around them.
- A null `recordId` keeps a new record's draft under `new`; a handle keeps to the user and organization it opened in.
- Storage choice: `sessionDraftStorage` (default), `localDraftStorage`, `memoryDraftStorage`, `webDraftStorage` or your
  own `DraftStorage`, synchronous or asynchronous; a browser `Storage` also works as it is.
- `@masonlab/ng-form-drafts/indexeddb`: `indexedDbDraftStorage`, drafts in IndexedDB with no dependency.
- `injectFormDrafts`: `clearAll` for sign-out and `purgeExpired`, both promises that never reject; expired drafts are
  purged at start-up.
- `warnBeforeUnload`: the browser's leave-page warning while there are unsaved changes.
- `@masonlab/ng-form-drafts/forms`: `controlDraftAccess` for reactive forms (raw value, restores as a dirty edit).
- `@masonlab/ng-form-drafts/router`: `confirmLeavingUnsaved` guard, `HoldsUnsavedChanges` and
  `provideUnsavedChangesConfirm` for your own dialog.

[Unreleased]: https://github.com/masonlab-one/ng-form-drafts/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/masonlab-one/ng-form-drafts/releases/tag/v0.1.0
