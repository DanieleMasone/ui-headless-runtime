# Testing strategy

Vitest unit tests cover state ownership, event cancellation, collections, reason codes, positioning, timers, async races, cleanup, SSR import, and every component controller. V8 coverage enforces 95% for statements, branches, functions, and lines without excluding production modules.

Vitest Browser Mode uses the official Playwright provider and Chromium for real focus, keyboard, pointer, bubbling, composed path, scroll lock, and nested overlays. Playwright then serves `site-dist`, the production Pages artifact, across Chromium, Firefox, and WebKit. A separate axe suite checks initial and interactive component states plus manually asserted focus and keyboard contracts.

`npm run build:site` makes the published coverage summary portable by expressing source paths
relative to the repository. `npm run site:check` verifies those paths and the total used by the
coverage badge.

The Pages build adapts the generated TypeDoc and Istanbul HTML for headings, landmarks, keyboard navigation, and contrast. The accessibility project checks representative API and coverage routes, including search, filtering, and sorting. The original reports and coverage metrics stay intact.

Chromium axe scans complement explicit checks for keyboard focus, active descendants, announcements, and computed contrast. Cross-browser tests exercise native keyboard editing, hover persistence, and mobile search. The [accessibility review record](../accessibility/demo-conformance) tracks the remaining manual checks.

The package smoke test installs the real tarball into an isolated consumer and verifies ESM, CJS, IIFE, declarations, exports, SSR import, and contents.

The separate CodeQL workflow runs the default security queries for JavaScript and TypeScript and for GitHub Actions in parallel. It runs on pushes and pull requests targeting `main` and on manual dispatch. Both analyses run without installing dependencies or building the project.

CodeQL examines source code and workflows. The CI and release workflows use `npm audit` to check the root dependency tree against published advisories. Each standalone consumer has its own lockfile and is audited separately during dependency maintenance.
