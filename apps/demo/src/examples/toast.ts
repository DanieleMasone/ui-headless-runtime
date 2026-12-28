import { createToast, type ToastRecord } from 'ui-headless-runtime';
import { adaptController } from './shared/controller-adapter';
import { button, createStage, element } from './shared/dom';
import type { ExampleContext, ExampleInstance } from './shared/types';

export default function createToastExample({
  scenario,
  mount,
  emit,
}: ExampleContext): ExampleInstance {
  const stage = createStage(mount, scenario);
  const controller = createToast({ maxVisible: 2 });
  const region = element('div');
  region.className = 'toast-region';
  region.setAttribute('role', 'region');
  region.setAttribute('aria-label', 'Notifications');
  const announcements = { polite: element('div'), assertive: element('div') };
  announcements.polite.setAttribute('role', 'status');
  announcements.assertive.setAttribute('role', 'alert');
  for (const live of Object.values(announcements)) live.className = 'visually-hidden';

  const action =
    scenario === 'queue'
      ? button('Create priority queue', () => {
          controller.show({ id: 'low', message: 'Background sync', priority: 0, duration: null });
          controller.show({
            id: 'urgent',
            message: 'Deployment failed',
            priority: 10,
            duration: null,
            politeness: 'assertive',
            status: 'error',
          });
          controller.show({
            id: 'medium',
            message: 'Review requested',
            priority: 5,
            duration: null,
          });
        })
      : scenario === 'promise'
        ? button('Track deployment promise', () => {
            void controller.promise(Promise.resolve('production'), {
              loading: 'Deploying…',
              success: (target) => `Deployed to ${target}`,
              error: 'Deployment failed',
            });
          })
        : button('Create pausable notification', () => {
            const current = controller.getSnapshot().all.find((toast) => toast.id === 'pausable');
            if (!current) {
              controller.show({ id: 'pausable', message: 'Import in progress', duration: 5000 });
              controller.pause('pausable');
            } else if (current.paused) controller.resume(current.id);
            else controller.pause(current.id);
          });

  stage.append(action, region, announcements.polite, announcements.assertive);
  const createItem = (toast: ToastRecord) => {
    const item = element('div');
    item.className = 'toast';
    const message = element('span');
    const paused = element('small', 'Timer paused');
    const dismiss = button('Dismiss', () => controller.dismiss(toast.id));
    item.append(message, paused, dismiss);
    return { item, message, paused, dismiss, release: controller.bindPause(toast.id, item) };
  };
  const items = new Map<string, ReturnType<typeof createItem>>();
  return adaptController(
    controller,
    (snapshot) => {
      const visibleIds = new Set(snapshot.visible.map((toast) => toast.id));
      let restoreFocus = false;
      for (const [id, row] of items) {
        if (visibleIds.has(id)) continue;
        restoreFocus ||= row.item.contains(document.activeElement);
        row.release();
        row.item.remove();
        items.delete(id);
      }
      snapshot.visible.forEach((toast, index) => {
        const row = items.get(toast.id) ?? createItem(toast);
        items.set(toast.id, row);
        if (row.message.textContent !== toast.message) {
          row.message.textContent = toast.message;
          row.dismiss.setAttribute('aria-label', `Dismiss ${toast.message}`);
          announcements[toast.politeness].textContent = toast.message;
        }
        row.item.dataset.status = toast.status;
        row.paused.hidden = !toast.paused || toast.duration === null;
        const current = region.children.item(index);
        if (current !== row.item) region.insertBefore(row.item, current);
      });
      if (scenario === 'pause') {
        const current = snapshot.visible[0];
        action.textContent = current
          ? current.paused
            ? 'Resume notification'
            : 'Pause notification'
          : 'Create pausable notification';
      }
      if (restoreFocus) {
        const next = snapshot.visible[0];
        (next ? items.get(next.id)?.dismiss : action)?.focus();
      }
    },
    emit,
    () => {
      for (const row of items.values()) row.release();
      items.clear();
    },
  );
}
