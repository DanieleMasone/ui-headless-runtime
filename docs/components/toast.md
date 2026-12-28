# Toast

## Overview

Priority queue, pausable timers, announcements, and promise lifecycle.

Pattern: Status / Alert. Status: stable.

## When to use

- Ephemeral feedback queues with deterministic ordering, max visible items, and polite/assertive announcements.
- Promise lifecycles that should move from loading to success or error while preserving original rejection behavior.

## When not to use

- Blocking confirmation flows; use Dialog.
- Persistent inboxes or notification centers that need durable storage.

## Import

```ts
import { createToast } from 'ui-headless-runtime';
```

## Controller creation

Create Toast during component mount or setup, subscribe before rendering derived UI, and keep every cleanup returned by registrations or DOM binding.

## Options

- Public options: `getToasts`, `maxVisible`, `onToastsChange`, `subscribeToasts`.
- Duration, priority, ID, politeness, message, and status belong to each `ToastInput`; there is no controller-wide default-duration option.

## Snapshot

- Snapshot fields: `all`, `controlled`, `queued`, `visible`.
- Each `ToastRecord` contains `duration`, `id`, `message`, `paused`, `politeness`, `priority`, `sequence`, and `status`. Remaining time is internal timer state rather than a snapshot field.

## Commands

- Component commands: `bindPause`, `dismiss`, `pause`, `promise`, `resume`, `show`, `update`.

## Events

- Events: `beforeShow`, `dismiss`, `show`, `stateChange`, `update`.
- Promise success/error updates and timeout dismissals use the same public update/dismiss events and typed reason details.

## Change reasons

- Change reasons: `programmatic`, `timeout`, `dismiss`, `promise`, `update`.

## Controlled mode

Toast is normally uncontrolled; if mirrored externally, keep IDs stable and treat the runtime queue as the ordering authority.

## Uncontrolled mode

The controller owns queue order, timer bookkeeping, and promise transitions.

## DOM binding

- Render visible toasts from the snapshot and wire dismiss controls to `dismiss`.

## Required markup

- Mount persistent polite and assertive live regions alongside the notification list. Update their text when a message appears or changes. Keep timer updates and dismiss buttons outside those regions.

## ARIA contract

- Use polite/assertive metadata per toast; loading and status messages should remain perceivable.

## Keyboard interaction

- Tab: Reach consumer-provided dismiss controls.

## Focus behavior

- Toasts do not move focus automatically; user-provided actions remain in the normal tab order.
- Keep a stable element per toast ID. If dismissal removes the focused control, move focus to the next available action or back to the control that created the notification.
- `bindPause` keeps a timed notification paused while the pointer or focus remains inside it. Provide a persistent alternative for information that users must act on.

## Nested behavior

- Multiple toast controllers should use distinct regions to avoid duplicate announcements.

## Cleanup

- Destroy clears all timers, pause bookkeeping, and pending promise UI updates.

## Minimal lifecycle example

```ts
import { createToast } from 'ui-headless-runtime';

const controller = createToast();
const unsubscribe = controller.subscribe((snapshot) => {
  console.log(snapshot);
});

console.log(controller.getSnapshot());
unsubscribe();
controller.destroy();
```

The production demo loads the exact executable module from [`apps/demo/src/examples/toast.ts`](https://github.com/DanieleMasone/ui-headless-runtime/blob/main/apps/demo/src/examples/toast.ts).

## Edge cases

- `queue`: Visible capacity and deterministic ordering.
- `promise`: Loading becomes success or error.
- `pause`: Remaining timeout survives interaction.

## Limitations

- The runtime does not persist notifications across page loads.

## Related links

- [Live demo](https://DanieleMasone.github.io/ui-headless-runtime/#/components/toast)
- [User Guide: controllers](../guide/controllers)
- [User Guide: rendering contract](../guide/rendering-contract)

## API reference

See [`createToast`](https://DanieleMasone.github.io/ui-headless-runtime/api/functions/createToast.html).
