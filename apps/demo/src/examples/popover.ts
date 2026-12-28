import { createPopover } from 'ui-headless-runtime';
import { controlledBoolean } from './shared/controlled-boolean';
import { adaptController } from './shared/controller-adapter';
import { applyPosition, button, createStage, element } from './shared/dom';
import type { ExampleContext, ExampleInstance } from './shared/types';

export default function createPopoverExample({
  scenario,
  mount,
  emit,
}: ExampleContext): ExampleInstance {
  const stage = createStage(mount, scenario);
  const controller = createPopover({
    positioning: { placement: scenario === 'edge' ? 'top-end' : 'bottom-start' },
    ...controlledBoolean(scenario),
  });
  const trigger = button('Toggle details', () => controller.toggle({ reason: 'trigger' }));
  const content = element('section');
  content.className = 'overlay-surface popover';
  content.setAttribute('role', 'region');
  content.setAttribute('aria-label', 'Deployment details');
  content.append(element('p', 'Coordinates come from the shared positioning engine.'));
  stage.append(trigger, content);
  const unbind = controller.bind({ trigger, content });
  const releasePosition = controller.on('afterOpen', () => controller.updatePosition());
  return adaptController(
    controller,
    (snapshot) => {
      content.id = snapshot.contentId;
      trigger.setAttribute('aria-controls', snapshot.contentId);
      trigger.setAttribute('aria-expanded', String(snapshot.open));
      content.hidden = !snapshot.open;
      applyPosition(content, snapshot.position);
    },
    emit,
    () => {
      releasePosition();
      unbind();
    },
  );
}
