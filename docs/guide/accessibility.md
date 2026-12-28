# Accessibility

UI Headless Runtime provides behavior and metadata needed for accessible patterns. It does not make the rendered product automatically conformant.

## Runtime responsibilities

- Keyboard models.
- Focus movement and restoration.
- Roving tabindex and active descendant patterns.
- Stable ID relationships.
- Overlay ordering.
- Disabled item behavior.
- Live announcement metadata.

## Consumer responsibilities

- Visible labels and accessible names.
- Correct semantic markup.
- Content quality.
- Contrast and forced-colors behavior.
- Zoom and reflow.
- Assistive-technology testing in the final UI.

Check text contrast against the rendered background. Where a boundary or focus indicator identifies a control or its state, check for at least 3:1 contrast with adjacent colors. Give controls a visible focus indicator and check that sticky navigation and overlays leave the focused control visible.

For editable inputs, preserve composition and native editing. Keep the active descendant in sync with rendered options. Announce meaningful status changes without replaying the entire collection on each update.

Avoid claims such as "fully WCAG compliant" for the library alone. Accessibility depends on the integrated product.

## Published demo and documentation

The published demo and generated documentation are designed and tested against applicable WCAG 2.2 AA criteria. Their scope, automated checks, versioned manual review, consumer boundary, and known limitations are recorded in [Demo and documentation accessibility conformance](../accessibility/demo-conformance).
