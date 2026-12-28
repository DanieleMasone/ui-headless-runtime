import { createCommandPalette } from 'ui-headless-runtime';
import { adaptController } from './shared/controller-adapter';
import { button, createStage, element, setActiveDescendant } from './shared/dom';
import type { ExampleContext, ExampleInstance } from './shared/types';

export default function createCommandPaletteExample({
  scenario,
  mount,
  emit,
}: ExampleContext): ExampleInstance {
  const stage = createStage(mount, scenario);
  const controller = createCommandPalette({
    ...(scenario === 'empty' ? { defaultQuery: 'no matching command' } : {}),
  });
  const trigger = button('Open command palette', () => controller.open());
  trigger.setAttribute('aria-haspopup', 'dialog');
  const content = element('section');
  content.id = 'lab-command-dialog';
  trigger.setAttribute('aria-controls', content.id);
  content.className = 'overlay-surface';
  content.setAttribute('aria-label', 'Command palette');
  const input = element('input');
  input.setAttribute('aria-label', 'Search commands');
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  const results = element('div');
  results.id = 'command-palette-results';
  results.setAttribute('role', 'listbox');
  results.setAttribute('aria-label', 'Command results');
  input.setAttribute('aria-controls', results.id);
  const empty = element('p', 'No matching commands.');
  empty.setAttribute('role', 'status');
  const close = button('Close palette', () => controller.close());
  content.append(input, results, empty, close);
  stage.append(trigger, content);
  const cleanups = [
    controller.registerCommand({
      id: 'new',
      text: 'Create workspace',
      group: 'Workspace',
      perform: () => undefined,
    }),
    controller.registerCommand({
      id: 'invite',
      text: 'Invite member',
      group: 'People',
      perform: () => undefined,
    }),
  ];
  const unbind = controller.bind({ trigger, content });
  const updateQuery = () => controller.setQuery(input.value, { reason: 'input' });
  input.addEventListener('input', (event) => {
    if (!event.isComposing) updateQuery();
  });
  input.addEventListener('compositionend', updateQuery);
  input.addEventListener('keydown', (event) => controller.handleKeyDown(event));
  // The site owns the document shortcut. Scope this example to its own controls.
  stage.addEventListener('keydown', (event) => {
    if (event.isComposing || event.altKey || event.shiftKey || event.key.toLowerCase() !== 'k')
      return;
    if (!(event.metaKey || event.ctrlKey)) return;
    event.preventDefault();
    event.stopPropagation();
    if (controller.getSnapshot().open) controller.close({ reason: 'keyboard', event });
    else controller.open({ reason: 'keyboard', event });
  });
  return adaptController(
    controller,
    (snapshot) => {
      content.hidden = !snapshot.open;
      trigger.setAttribute('aria-expanded', String(snapshot.open));
      content.setAttribute('role', 'dialog');
      content.setAttribute('aria-modal', 'true');
      if (input.value !== snapshot.query && document.activeElement !== input)
        input.value = snapshot.query;
      input.setAttribute('aria-expanded', String(snapshot.open));
      setActiveDescendant(
        input,
        snapshot.open && snapshot.activeId ? `command-option-${snapshot.activeId}` : null,
      );
      empty.hidden = !snapshot.empty;
      results.hidden = snapshot.empty;
      results.replaceChildren(
        ...snapshot.commands.map((command) => {
          const result = button(
            scenario === 'groups' && command.group
              ? `${command.group} — ${command.text}`
              : command.text,
            () => controller.select(command.id, { reason: 'pointer' }),
          );
          result.setAttribute('role', 'option');
          result.id = `command-option-${command.id}`;
          result.tabIndex = -1;
          result.dataset.active = String(command.id === snapshot.activeId);
          result.addEventListener('mousedown', (event) => event.preventDefault());
          result.setAttribute('aria-selected', String(command.id === snapshot.activeId));
          return result;
        }),
      );
    },
    emit,
    () => {
      unbind();
      cleanups.forEach((cleanup) => cleanup());
    },
  );
}
