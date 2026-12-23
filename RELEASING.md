# Releasing

How a change reaches npm. No token is stored; publishing uses npm trusted publishing and attaches a provenance
statement that links the package to the workflow run.

| Package                    | Folder | Tag      | Workflow      | Environment |
| -------------------------- | ------ | -------- | ------------- | ----------- |
| `@masonlab/ng-form-drafts` | `lib/` | `vX.Y.Z` | `release.yml` | `npm`       |

## Flow

```mermaid
sequenceDiagram
    autonumber
    actor Dev as Contributor
    actor M as Maintainer
    participant GH as GitHub
    participant CI as ci workflow
    participant V as release: verify job
    participant P as release: npm job
    participant NPM as npm registry

    Dev->>GH: Pull request to main
    GH->>CI: format, lint, typecheck, test, build,<br/>API report, publint and attw, pack,<br/>and the tests on Angular 20 and 21
    CI-->>GH: required check "node"
    M->>GH: Squash-merge
    M->>GH: Create release with tag vX.Y.Z on main
    GH->>V: push tag v*
    V->>V: Fail unless the tag is on main, matches<br/>the package version and has a changelog section
    V->>V: format, lint, typecheck, test, build, API report, package lint
    V-->>P: all checks passed
    P-->>M: Waits for "npm" environment approval
    M->>P: Approve
    P->>NPM: npm publish ./dist --provenance --access public<br/>(dist-tag "next" for prereleases)
```

## Before tagging

1. Set the version in `lib/package.json`.
2. If the public API changed, update the API report under `etc/` (`npm run api` shows the difference).
3. Rename `[Unreleased]` in `CHANGELOG.md` to the version and date, and add a fresh `[Unreleased]`.
4. Merge to `main`, then create the GitHub release with tag `vX.Y.Z`.

## Guards

- `main` is protected: pull request and the `node` check required, no force-push.
- The release refuses tags that are not on `main`, that do not match the package version, or that have no changelog
  section.
- Every check runs before anyone is asked to approve, so an approval never publishes an untested build.
- The `npm` environment needs a maintainer's approval.
- A published npm version cannot be reused, even after it is unpublished.
- After a release is published, the `issues` workflow comments the version on every issue fixed in it and closes them.

## First release

Once, before the first tag: publish a placeholder version of `@masonlab/ng-form-drafts` by hand, add a trusted
publisher on npm for this repository with workflow `release.yml` and environment `npm`, and create the `npm`
environment on GitHub with a required reviewer and the tag rule `v*`.
