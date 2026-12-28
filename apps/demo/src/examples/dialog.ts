import { createDialog, type DialogController } from 'ui-headless-runtime';
import { adaptController } from './shared/controller-adapter';
import { button, createStage, element } from './shared/dom';
import type { ExampleContext, ExampleInstance } from './shared/types';

export default function createDialogExample({
  scenario,
  mount,
  emit,
}: ExampleContext): ExampleInstance {
  const stage = createStage(mount, scenario);
  const bindDialog = (
    controller: DialogController,
    parent: HTMLElement,
    title: string,
    nested = false,
  ) => {
    const suffix = nested ? 'nested dialog' : 'dialog';
    const trigger = button('Open ' + suffix, () => controller.open({ reason: 'trigger' }));
    const content = element('section');
    content.className = 'overlay-surface';
    const heading = element(nested ? 'h4' : 'h3', title);
    content.append(heading);
    if (!nested) content.append(element('p', 'Confirm the account change.'));
    if (scenario !== 'no-tabbable') {
      content.append(button('Close ' + suffix, () => controller.close()));
    }
    trigger.setAttribute('aria-haspopup', 'dialog');
    parent.append(trigger, content);
    const unbind = controller.bind({ trigger, content });
    const instance = adaptController(
      controller,
      (snapshot) => {
        trigger.setAttribute('aria-controls', snapshot.contentId);
        trigger.setAttribute('aria-expanded', String(snapshot.open));
        content.id = snapshot.contentId;
        heading.id = snapshot.contentId + '-title';
        content.setAttribute('aria-labelledby', heading.id);
        content.hidden = !snapshot.open;
        content.setAttribute('role', snapshot.role);
        if (snapshot.ariaModal) content.setAttribute('aria-modal', 'true');
        else content.removeAttribute('aria-modal');
      },
      emit,
      unbind,
    );
    return { content, instance };
  };
  const primary = bindDialog(
    createDialog({ modal: scenario !== 'non-modal' }),
    stage,
    'Account confirmation',
  );
  if (scenario !== 'nested') return primary.instance;
  const nested = bindDialog(
    createDialog({ id: 'nested-dialog' }),
    primary.content,
    'Nested confirmation',
    true,
  );
  return {
    getSnapshot: primary.instance.getSnapshot,
    destroy() {
      nested.instance.destroy();
      primary.instance.destroy();
    },
  };
}
