import { createTooltip, type TooltipOptions } from 'ui-headless-runtime';
import { adaptController } from './shared/controller-adapter';
import { button, createStage, element } from './shared/dom';
import type { ExampleContext, ExampleInstance } from './shared/types';

export default function createTooltipExample({
  scenario,
  mount,
  emit,
}: ExampleContext): ExampleInstance {
  const stage = createStage(mount, scenario);
  stage.classList.add('tooltip-stage');
  const mountTooltip = (label: string, description: string, options: TooltipOptions) => {
    const controller = createTooltip({ ...options, scope: 'laboratory' });
    const trigger = button(label, () => trigger.focus());
    const content = element('div', description);
    content.className = 'overlay-surface';
    content.setAttribute('role', 'tooltip');
    stage.append(trigger, content);
    const unbind = controller.bind(trigger, content);
    return adaptController(
      controller,
      (snapshot) => {
        trigger.id = snapshot.triggerId;
        if (snapshot.ariaDescribedby)
          trigger.setAttribute('aria-describedby', snapshot.ariaDescribedby);
        else trigger.removeAttribute('aria-describedby');
        content.id = snapshot.contentId;
        content.hidden = !snapshot.open;
      },
      emit,
      unbind,
    );
  };
  const primary = mountTooltip(
    'Inspect deployment status',
    'Last successful deployment: 14 minutes ago',
    { openDelay: scenario === 'focus' ? 0 : 300 },
  );
  if (scenario !== 'scope') return primary;
  const sibling = mountTooltip('Inspect build status', 'Build completed successfully', {
    id: 'sibling-tooltip',
    openDelay: 0,
  });
  return {
    getSnapshot: primary.getSnapshot,
    destroy() {
      sibling.destroy();
      primary.destroy();
    },
  };
}
