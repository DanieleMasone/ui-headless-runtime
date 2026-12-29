# Contributing

## Setup

Install Node 24 and npm 11, clone the repository, and run `npm ci`. Run `npm run setup:browsers` before local Playwright checks. Use `npm run dev` for the demo and `npm run build:lib` when changing package exports.

Run `node scripts/check-npm-lockfiles.mjs` when editing dependency resolutions. CI checks tracked
lockfiles before installing. External packages must resolve to public npm tarballs with integrity
values. The root workspace links use relative paths.

GitHub Actions references are pinned to upstream release commits. When updating a pin, verify
the new commit against the official release tag and update the version comment.

The standalone framework consumers are intentionally outside the root workspaces. When changing
`examples/consumers/**`, run `npm run examples:verify`; it performs an independent `npm ci`,
typecheck, and production build for each committed consumer lockfile. The consumer workflow runs
on pull requests and `main` pushes affecting the examples or their verification, and supports
manual dispatch.

## Development checks

Run `npm run format`, `npm run lint`, `npm run unused:check`, and `npm run typecheck`. Unit tests use `npm run test:unit`; coverage uses `npm run test:coverage`; real-browser integration uses `npm run test:browser`. Playwright uses the production `site-dist` artifact, so run coverage, `npm run build`, `npm run docs:check`, `npm run build:site`, and `npm run site:check` before `npm run test:acceptance`.

Dependency version updates are manual. Run `npm outdated` and `npm audit` before each release, quarterly during maintenance, and immediately when a security alert requires action. Dependabot security alerts and the dependency graph remain useful, but version-update PRs are intentionally disabled to avoid noisy grouped toolchain updates. The exact `vitepress@2.0.0-alpha.21` development dependency is a documentation-only prerelease exception. Replace it only with a stable audit-clean release that passes documentation, site, and acceptance gates.

The CodeQL workflow uses Advanced Setup. Before enabling it, check **Settings → Security → Advanced Security → CodeQL analysis**. If Default Setup is active, select **Switch to advanced** and confirm **Disable CodeQL** before merging the workflow. Review findings under **Security → Code scanning**. Run `npm audit` separately in the root and each standalone consumer during dependency maintenance.

## Public API and docs

Add TSDoc before exporting a symbol. Run `npm run api:check`; when the intended surface changes, run `npm run api:update` once and review the diff. Build TypeDoc with `npm run docs:api`, the static documentation with `npm run docs:site`, and validate it with `npm run docs:check`.

Keep documentation in English. Use `README.md` as a short landing page and put product-facing usage material in `docs/guide/`. Update component pages only with component-specific behavior; move shared lifecycle, state, DOM binding, accessibility, SSR, testing, and troubleshooting material to the User Guide. Demo links must target generated HTML routes, not local Markdown files.

Framework integration pages are consumer-side recipes under `docs/guide/frameworks/`. Executable
React, Vue, and Angular consumers live separately under `examples/consumers/`; their framework
dependencies must remain private to those projects and outside the root workspaces and core CI.
Neither recipes nor examples are official adapters. Import runtime symbols only from
`ui-headless-runtime`, show release/unsubscribe/destroy cleanup, and keep CSS consumer-owned.

## Accessibility

Test keyboard-only interaction, focus entry/containment/restoration, Arrow/Home/End behavior, disabled items, Escape, Tab/Shift+Tab, names, roles, and relationships. Add axe states but do not treat axe as sufficient. The consumer/runtime responsibility boundary must remain explicit, and changes to the published surface must update `docs/accessibility/demo-conformance.md` when its checklist or limitations change.

## Pull request checklist

- The change reuses shared layers and has complete cleanup.
- No avoidable `any`, broad lint suppression, or import-time DOM access was added.
- Public API/TSDoc/API report, neutral component catalog, demo registry, and exact source modules are coherent.
- README, User Guide, component docs, TypeDoc, and demo documentation links are coherent.
- No public demo or generated site link points to a raw `.md` file.
- Unit, browser, production E2E, accessibility, package smoke, and coverage gates pass.
- Changed framework consumers pass `npm run examples:verify` without workspace/file dependencies or internal imports.
- README/architecture/component/operations docs match actual behavior.

## Release

Maintainers follow the release operations documentation in `docs/releasing.md`. Do not add npm publish tokens or publish from branch pushes. The GitHub Release tag and package version must match exactly, and npm documentation must not claim the package is published until `npm view ui-headless-runtime version` succeeds.
