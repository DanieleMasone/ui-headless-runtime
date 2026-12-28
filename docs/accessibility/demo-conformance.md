# Demo and documentation accessibility conformance

## Scope

This statement covers the published UI Headless Runtime surfaces:

- The interactive demo at the site root.
- The component laboratory, including scenarios, state inspection, event history, executed source, keyboard tables, and accessibility contracts.
- The generated documentation site under `/docs/`, including the User Guide, framework integration recipes, component contracts, architecture pages, and release guidance.
- The generated TypeDoc API reference and HTML coverage report where navigation, reflow, focus visibility, and linked-surface checks apply.

The npm runtime package is not a rendered product. It supplies accessibility behavior primitives and metadata, while consumers supply the final markup, styling, labels, content, and integration.

## Target

The published demo and generated documentation are designed and tested against applicable WCAG 2.2 Level AA criteria. This is a project target supported by automated checks and the review record below, not a third-party certification or a claim that the runtime package makes every consumer application conformant.

Final consumer compliance depends on the rendered application and must be evaluated in that application's complete context.

## What is covered

- Keyboard access and absence of keyboard traps.
- Visible focus, logical focus order, focus entry, focus movement, and focus restoration.
- Page headings, landmarks, skip navigation, and understandable navigation labels.
- Programmatic names, roles, values, states, and ARIA relationships.
- Text and non-text color contrast in the maintained demo themes.
- Reflow at narrow viewports, zoom-oriented layouts, text spacing resilience, and contained scrolling for code and tables.
- Pointer target size for primary navigation and laboratory controls.
- Status messages that announce concise outcomes without making full event logs live regions.
- Reduced-motion preferences and forced-colors compatibility.
- Accessible desktop and mobile navigation.

## What is not guaranteed by the runtime package alone

The runtime cannot guarantee the following in a consumer product:

- Consumer markup or landmark structure.
- Consumer-provided labels, descriptions, validation messages, or content.
- Consumer styling, final color contrast, focus indicators, reflow, target size, or motion.
- Screen-reader behavior after a consumer changes roles, relationships, DOM order, or controller bindings.
- Accessibility of third-party framework adapters or application code not maintained in this repository.

Consumers must test the final rendered experience with its real content, styles, supported browsers, input methods, and assistive technologies.

## Automated checks

The repository combines automated scans with explicit behavioral checks.

- Axe checks for the demo shell, component examples in initial and active states, and representative generated documentation pages, including the React, Vue, and Angular recipes.
- Playwright keyboard and focus assertions for navigation, dialogs, composite widgets, search, mobile controls, focus trapping, and focus restoration.
- Responsive Playwright assertions at desktop, tablet, and mobile widths, including 320 CSS pixels, with contained code/table scrolling and no document-level horizontal overflow.
- Static documentation and Pages-artifact checks for required routes, generated HTML links, the configured base path, localhost references, raw Markdown links, and workspace source-path leaks.
- Real-browser integration coverage for focus, keyboard, pointer, bubbling, composed paths, overlay stacking, and cleanup.

The standalone React, Angular, and Vue examples were also checked in Chromium against npm 1.0.0. They are separate applications outside the published Pages artifact.

The relevant local gates are `npm run test:acceptance`, `npm run docs:check`, and `npm run site:check`. The CI workflow runs those checks against the production Pages artifact before deployment.

## Manual review checklist

Review version **2026-12-28**. The status applies to the evidence in each row. Verified checks cover the stated cases. Partial checks have outstanding scenarios.

| Area                             | WCAG 2.2 criteria                     | Status               | Review evidence or boundary                                                                                                                                                                                                                                                       |
| -------------------------------- | ------------------------------------- | -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Keyboard access and focus        | 2.1.1, 2.1.2, 2.4.3, 2.4.7, 2.4.11    | `partially verified` | Tests cover keyboard search, mobile panels, nested dialogs, submenu dismissal, focus restoration, and visibility of the mobile search field. Full keyboard traversal of every generated page remains open.                                                                        |
| Headings and landmarks           | 1.3.1, 2.4.1, 2.4.5, 2.4.6            | `verified`           | The production demo, documentation, API, and coverage pages were scanned for headings and landmarks. Keyboard checks exercise skip navigation in the demo and API.                                                                                                                |
| Names, roles, and relationships  | 1.3.1, 4.1.2                          | `partially verified` | Axe and DOM assertions cover the shell, component laboratories, and generated pages. Tests check active descendants, disabled items, tab orientation, and the combobox's list autocomplete contract.                                                                              |
| Hover and focus content          | 1.4.13                                | `verified`           | The tooltip stays visible when the pointer enters its text. Escape dismisses it while the trigger retains focus.                                                                                                                                                                  |
| Contrast and use of color        | 1.4.1, 1.4.3, 1.4.11                  | `partially verified` | Computed colors for the search button, theme and scenario selects, and editable input meet 3:1 for the identifying boundary against both adjacent surfaces. Tests compare explicit and system themes, including warning and danger. Decorative borders serve a different purpose. |
| Reflow and spacing               | 1.4.4, 1.4.10, 1.4.12                 | `partially verified` | Tests cover 320 CSS pixels, contained code and table scrolling, and text-spacing overrides on the dialog and accessibility guide. Manual zoom and additional layouts remain open.                                                                                                 |
| Pointer targets                  | 2.5.8                                 | `partially verified` | Primary navigation and laboratory controls have size checks. Inline links and spacing exceptions require review in context.                                                                                                                                                       |
| Status messages                  | 4.1.3                                 | `partially verified` | Tests check loading, empty results, persistent toast announcement nodes, and focus during queue promotion. Spoken output requires assistive technology.                                                                                                                           |
| Dragging movements               | 2.5.7                                 | `not applicable`     | The site has no drag-only interaction.                                                                                                                                                                                                                                            |
| Authentication                   | 3.3.8                                 | `not applicable`     | The site has no authentication flow.                                                                                                                                                                                                                                              |
| Consumer-rendered products       | All applicable criteria               | `consumer-owned`     | Applications own final markup, labels, styling, content, and product-level testing.                                                                                                                                                                                               |
| Screen readers and touch devices | Assistive-technology interoperability | `pending`            | Named screen-reader combinations, physical touch devices, and operating-system high-contrast settings await manual testing.                                                                                                                                                       |

## Known limitations

- The project has not undergone an independent third-party WCAG certification audit.
- Axe cannot detect every focus, reading-order, content-quality, target-size, or assistive-technology issue; explicit assertions and manual review remain necessary.
- The automated cross-browser matrix uses Chromium, Firefox, and WebKit, while the accessibility project uses Chromium. An exhaustive named screen-reader, browser, operating-system, and touch-device matrix is still pending.
- The Pages build adapts TypeDoc and coverage HTML. Changes to upstream templates can affect those adaptations. Representative keyboard checks cover search, filtering, and sorting.
- New scenarios, documentation plugins, theme changes, or browser behavior can change the result and require this checklist to be reviewed again.

Report an accessibility defect through the GitHub issue tracker with the affected URL, browser, assistive technology, input method, viewport, color preference, and a minimal reproduction.

## Badge policy

README badges report dynamic project status. The accessibility review lives on this page. The project uses no static accessibility score or WCAG compliance badge.
