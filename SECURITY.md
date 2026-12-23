# Security policy

## Supported versions

Only the latest released version on npm gets security fixes. Before 1.0.0, that is the latest 0.x release.

## Reporting a vulnerability

Please **don't** open a public issue. Report it privately through GitHub's
[private vulnerability reporting](https://github.com/masonlab-one/ng-form-drafts/security/advisories/new).

Include what you found, how to reproduce it, and which version it affects. We aim to reply within 5 working days and to
agree a disclosure date with you.

## Scope

In scope: the `@masonlab/ng-form-drafts` package in this repository.

## What drafts hold, and where

- Drafts are plain JSON in web storage: session storage by default, or whatever `storage` returns. Any script running
  on your origin can read them, as it can read the form itself. Keep your Content Security Policy tight.
- **Secrets are left out.** Fields whose name contains `password`, `secret` or `token` are never written, at any
  depth. Add card numbers, one-time codes and similar fields to `exclude`, or keep those forms without a draft.
- Drafts are keyed by your `scope`. Make it identify the signed-in user (and organization), and call
  `injectFormDrafts().clearAll()` on sign-out, so the next person on a shared computer finds nothing.
- Session storage ends with the tab. Choosing local storage or IndexedDB keeps drafts across tabs and restarts until
  they expire (7 days by default) or are cleared: weigh that against the data in your forms.
- A restored draft is data the user typed earlier. Validate it on the server as you validate any submission.

## Verifying a package

Every release is published from this repository's `release` workflow with npm provenance. Check it with
`npm audit signatures`, or on the package's npm page.
