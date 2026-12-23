# Contributing

Thanks for helping. A few rules keep the package small and dependable:

1. **Small and dependency-free.** The package depends only on Angular and RxJS, and uses no decorators, so one build
   works on every Angular version in its peer range. Open an issue before adding a dependency or a decorator.
2. **Tests first.** Every behaviour change comes with a test next to the code (`*.spec.ts`). CI runs them on every
   supported Angular major.
3. **No browser globals in the library.** Reach `window`, `document` and storage through Angular's `DOCUMENT`, so
   server rendering and tests work; ESLint enforces it.
4. **Public API.** Everything exported from `lib/src/public-api.ts`, `lib/forms/src/public-api.ts` and
   `lib/router/src/public-api.ts` is public. It is
   tracked in `etc/*.api.md` by API Extractor: CI fails if the API changes without those reports (run
   `npm run build && npm run api:update` and commit `etc/`), and if an export has no doc comment. Before 1.0.0 a minor
   version may break it; from 1.0.0 on, a breaking change needs a new major version.
5. **Changelog.** Add a line under `[Unreleased]` in `CHANGELOG.md`.
6. **Link the issue.** Write `For #16` on its own line in the pull request, not `Fixes #16`: an issue closes when the
   release with its fix is published, not at merge.

No contributor licence agreement is needed: contributions are accepted under the project's MIT OR Apache-2.0 licence.

## Reporting security issues

See [SECURITY.md](SECURITY.md). Please don't open a public issue.

## Build and test

You need Node.js 22.14 or later (CI uses Node 24).

```sh
npm ci
npm test            # unit tests (Vitest)
npm run lint        # ESLint (typescript-eslint strict, type-checked)
npm run typecheck
npm run format      # Prettier
npm run build       # Angular CLI library builder, into dist/
npm run api         # public API against etc/*.api.md
npm run lint:package # publint + are-the-types-wrong
```

To run the tests on an older Angular major, as CI does: `node scripts/use-angular.mjs 20 && npm install && npm test`,
then restore `package.json`, `package-lock.json`
and `lib/src/signal-forms.spec.ts` (Signal Forms need Angular 21) with git.

## Releasing (maintainers)

The full release flow, with the checks each step runs, is in [RELEASING.md](https://github.com/masonlab-one/ng-form-drafts/blob/main/RELEASING.md).

1. Set the new version in `lib/package.json`.
2. Rename `[Unreleased]` in `CHANGELOG.md` to the new version and date, and add a fresh `[Unreleased]` section.
3. Merge to `main`, then create a release with the tag `vX.Y.Z` on `main` (it must match `lib/package.json`). The
   `release` workflow runs every check, then waits for the `npm` environment approval and publishes with provenance.
   Pre-releases (`vX.Y.Z-rc.1`) go to the `next` dist-tag.
