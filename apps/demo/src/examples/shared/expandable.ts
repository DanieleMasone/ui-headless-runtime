import type { DisclosureController, DisclosureOptions } from 'ui-headless-runtime';
import { adaptController } from './controller-adapter';
import { button, createStage, element } from './dom';
import { controlledBoolean } from './controlled-boolean';
import type { ExampleContext, ExampleInstance } from './types';

export function createExpandableExample(
  { scenario, mount, emit }: ExampleContext,
  label: string,
  create: (options: DisclosureOptions) => DisclosureController,
): ExampleInstance {
  const stage = createStage(mount, scenario);
  const controller = create({
    ...controlledBoolean(scenario),
    disabled: scenario === 'disabled',
  });
  const trigger = button(label, () => controller.toggle({ reason: 'trigger' }));
  const panel = element('div', 'The consumer renders this panel and owns every visual decision.');
  panel.className = 'example-panel';
  stage.append(trigger, panel);
  return adaptController(
    controller,
    (snapshot) => {
      trigger.id = snapshot.trigger.id;
      trigger.setAttribute('aria-controls', snapshot.trigger.ariaControls);
      trigger.setAttribute('aria-expanded', String(snapshot.trigger.ariaExpanded));
      trigger.disabled = snapshot.disabled;
      panel.id = snapshot.panel.id;
      panel.setAttribute('role', snapshot.panel.role);
      panel.hidden = snapshot.panel.hidden;
      panel.setAttribute('aria-labelledby', snapshot.panel.ariaLabelledby);
    },
    emit,
  );
}
