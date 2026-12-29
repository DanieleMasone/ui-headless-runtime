# Release operations

Publishing is triggered only by a published GitHub Release whose tag is `vX.Y.Z`. The package version must be exactly `X.Y.Z`. Stable releases publish with `latest`; prereleases use `next`.

## Published baseline

`ui-headless-runtime@0.1.0` was published manually as the one-time first public release that created
the npm package. `ui-headless-runtime@0.1.1` then validated the GitHub Release workflow through npm
Trusted Publishing OIDC. `ui-headless-runtime@1.0.0` was published through the same workflow as the
first stable release. The [v1.0.1 patch](https://github.com/DanieleMasone/ui-headless-runtime/releases/tag/v1.0.1)
was published through the same workflow. Check the current `latest` version with
`npm view ui-headless-runtime dist-tags`.

Do not rerun `v0.1.0`, `v0.1.1`, `v1.0.0`, or `v1.0.1` to publish. These npm versions already exist and npm
versions are immutable. Every future release must use the verified GitHub Release workflow and OIDC.

## npm Trusted Publishing setup

This external configuration is not performed by repository code:

1. In the npm package settings, configure a GitHub Actions trusted publisher.
2. Owner/user: `DanieleMasone`.
3. Repository: `ui-headless-runtime`.
4. Workflow filename: `release.yml`.
5. Environment name: leave blank; this repository does not use a GitHub environment for npm publishing.
6. Allowed action: `npm publish`.
7. Under publishing access, require 2FA and disallow token-based publishing after OIDC has been proven.

Do not add `NPM_TOKEN`, `NODE_AUTH_TOKEN`, or a GitHub environment named `npm` to the normal release workflow. Trusted publishing requires Node 22.14+ and npm 11.5.1+; this workflow uses Node 24 and the npm version declared by the repository. Provenance is automatic for a public package published through OIDC, so no provenance flag is required.

## Security audit policy

The release workflow checks tracked npm lockfiles before installing dependencies. Registry
tarballs must resolve to `https://registry.npmjs.org/` with integrity values. The root workspace
links remain relative. Run `node scripts/check-npm-lockfiles.mjs` to check the same policy locally.

The release workflow blocks all production dependency advisories,
regardless of severity, using `npm audit --omit=dev`.

HIGH and CRITICAL advisories in the complete dependency tree also
block publication through `npm audit --audit-level=high`.

LOW and MODERATE development dependency advisories remain visible
but do not block publication. Outstanding advisories are reviewed
during manual dependency maintenance.

The release audits cover the root workspaces. The standalone React, Vue, and Angular consumers
have independent lockfiles and require separate audits. For the `1.0.1` review, all production
audits returned zero findings. The root development tree reported 11 moderate findings through
`minimatch` and `semver` in lint and documentation tooling. React and Vue reported zero findings.
Angular reported 5 high and 13 moderate findings in its development tree, including archive
processing in `tar` and HTML traversal in `domutils`. These tools process inputs during installation
and builds. Their risks remain with the standalone example and warrant separate dependency review.

Do not use incompatible global overrides or `npm audit fix --force`
to bypass dependency compatibility issues.

## Release procedure

The following procedure applies to versions after `1.0.0`:

1. Update the root, demo, publishable package, and lockfile versions together; finalize the matching `CHANGELOG.md` entry.
2. Run `npm ci`, `npm run release:verify`, and inspect `npm pack --workspace ui-headless-runtime --dry-run`.
3. Commit the API report if the public surface intentionally changed.
4. Tag the verified commit `vX.Y.Z` and push it.
5. Publish the GitHub Release for that exact tag.
6. The verification job checks that the release commit matches the tag and is on `main`'s history. It runs the quality and metadata gates, tests the exact tarball, and uploads it with seven days of retention.
7. The publish job downloads that artifact by ID, checks the tarball's SHA-256 digest, and publishes it using OIDC. Only the publish job can request an OIDC token.
8. Verify npm contents, dist-tag, provenance, ESM/CJS install, and GitHub Release notes.
9. After publication, refresh the runtime entry in each standalone consumer lockfile with
   `npm update ui-headless-runtime --package-lock-only` from its project directory. Keep the
   `^1.0.0` range, review the lockfile diffs, then run `node scripts/check-npm-lockfiles.mjs`
   and `npm run examples:verify` from the root.

Versions cannot be overwritten. If publication fails after npm accepts a version, fix forward with
a new version. If validation fails before npm accepts it, correct the release according to
repository policy before publishing. Never rerun an existing npm version, including `v0.1.0`,
`v0.1.1`, `v1.0.0`, or `v1.0.1`.
