import { createNavigationMenu } from 'ui-headless-runtime';
import { adaptController } from './shared/controller-adapter';
import { applyPosition, button, createStage, element } from './shared/dom';
import type { ExampleContext, ExampleInstance } from './shared/types';

export default function createNavigationMenuExample({
  scenario,
  mount,
  emit,
}: ExampleContext): ExampleInstance {
  const stage = createStage(mount, scenario);
  const controller = createNavigationMenu({
    mode: scenario === 'compact' ? 'compact' : 'desktop',
  });
  const nav = element('nav');
  nav.setAttribute('aria-label', 'Example navigation');
  const panel = element('div');
  panel.id = controller.getSnapshot().contentId;
  panel.className = 'example-panel';
  panel.setAttribute('role', 'region');
  panel.setAttribute('aria-label', 'Navigation content');
  const cleanups: (() => void)[] = [];
  const triggers: HTMLButtonElement[] = [];
  for (const [itemId, label] of [
    ['products', 'Products'],
    ['solutions', 'Solutions'],
  ] as const) {
    const item = button(label, () => {
      if (controller.getSnapshot().openId === itemId) controller.close({ reason: 'pointer' });
      else controller.openItem(itemId, { reason: 'pointer' });
    });
    item.setAttribute('aria-controls', panel.id);
    // Include both the triggers and the panel links in WebKit's keyboard focus order.
    if (scenario === 'mega') item.tabIndex = 0;
    if (scenario !== 'compact') {
      item.addEventListener('pointerenter', (event) => {
        if (event.pointerType !== 'touch') controller.scheduleOpen(itemId, event);
      });
    }
    item.addEventListener('keydown', (event) => {
      // Let focus enter the mega panel. The binding closes it when focus leaves the navigation.
      if (scenario === 'mega' && event.key === 'Tab') return;
      controller.handleKeyDown(event);
    });
    nav.append(item);
    triggers.push(item);
    cleanups.push(controller.registerItem({ id: itemId, text: label, hasContent: true }, item));
  }
  if (scenario !== 'compact') {
    panel.addEventListener('pointerenter', (event) => {
      const { openId } = controller.getSnapshot();
      if (openId && event.pointerType !== 'touch') controller.scheduleOpen(openId, event);
    });
    stage.addEventListener('pointerleave', (event) => {
      if (event.pointerType !== 'touch' && !stage.contains(document.activeElement))
        controller.scheduleClose(event);
    });
  }
  if (scenario === 'mega') {
    panel.classList.add('popover', 'navigation-links');
    panel.replaceChildren(
      element('strong'),
      element('a', 'Runtime architecture'),
      element('a', 'Accessibility guidance'),
    );
    panel.querySelectorAll('a').forEach((link, index) => {
      link.href = index === 0 ? '#/architecture' : '#/architecture/accessibility';
      link.tabIndex = 0;
    });
  }
  stage.append(nav, panel);
  const releaseBinding = controller.bind({
    ...(triggers[0] ? { trigger: triggers[0], anchor: triggers[0] } : {}),
    content: panel,
  });
  return adaptController(
    controller,
    (snapshot) => {
      panel.id = snapshot.contentId;
      panel.hidden = snapshot.openId === null;
      if (scenario === 'mega') {
        const title = panel.querySelector('strong');
        if (title) title.textContent = snapshot.openId === 'products' ? 'Products' : 'Solutions';
        applyPosition(panel, snapshot.position);
      } else {
        panel.textContent =
          snapshot.openId === 'products'
            ? 'Explore the runtime and component library.'
            : 'Explore framework integration and accessibility guidance.';
      }
      triggers.forEach((trigger, index) => {
        const item = snapshot.items[index];
        trigger.setAttribute('aria-controls', snapshot.contentId);
        trigger.setAttribute('aria-expanded', String(item?.id === snapshot.openId));
      });
    },
    emit,
    () => {
      releaseBinding();
      cleanups.forEach((cleanup) => cleanup());
    },
  );
}
