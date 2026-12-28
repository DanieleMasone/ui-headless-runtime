import { createCombobox } from 'ui-headless-runtime';
import { adaptController } from './shared/controller-adapter';
import { button, createStage, element, setActiveDescendant } from './shared/dom';
import type { ExampleContext, ExampleInstance } from './shared/types';

export default function createComboboxExample({
  scenario,
  mount,
  emit,
}: ExampleContext): ExampleInstance {
  const stage = createStage(mount, scenario);
  const controller = createCombobox({
    ...(scenario === 'empty' ? { filter: () => false } : {}),
    ...(scenario === 'async'
      ? {
          loadOptions(query: string, signal: AbortSignal) {
            return new Promise<readonly { id: string; text: string; value: string }[]>(
              (resolvePromise, reject) => {
                const abort = () => {
                  window.clearTimeout(timer);
                  reject(new DOMException('Request aborted', 'AbortError'));
                };
                const timer = window.setTimeout(
                  () => {
                    signal.removeEventListener('abort', abort);
                    resolvePromise(
                      query
                        ? [{ id: 'remote-owner', text: `${query} (remote)`, value: query }]
                        : [],
                    );
                  },
                  query.length === 1 ? 80 : 20,
                );
                signal.addEventListener('abort', abort, { once: true });
              },
            );
          },
        }
      : {}),
  });
  const label = element('label', 'Assign owner');
  const input = element('input');
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-controls', controller.getSnapshot().listboxId);
  label.append(input);
  const list = element('div');
  list.className = 'listbox';
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-label', 'Owner suggestions');
  list.id = controller.getSnapshot().listboxId;
  const status = element('p');
  status.setAttribute('role', 'status');
  stage.append(label, list, status);
  const cleanups =
    scenario === 'async'
      ? []
      : [
          controller.registerOption({ id: 'ada', text: 'Ada Lovelace', value: 'ada' }),
          controller.registerOption({ id: 'grace', text: 'Grace Hopper', value: 'grace' }),
          controller.registerOption({
            id: 'margaret',
            text: 'Margaret Hamilton',
            value: 'margaret',
          }),
        ];
  input.addEventListener('input', (event) => controller.handleInput(event));
  input.addEventListener('compositionstart', () => controller.handleCompositionStart());
  input.addEventListener('compositionend', (event) => controller.handleCompositionEnd(event));
  input.addEventListener('keydown', (event) => controller.handleKeyDown(event));
  const unbind = controller.bind({ trigger: input, anchor: input, content: list });
  return adaptController(
    controller,
    (snapshot) => {
      if (!snapshot.composing && input.value !== snapshot.inputValue)
        input.value = snapshot.inputValue;
      input.setAttribute('aria-expanded', String(snapshot.open));
      const activeId = snapshot.open && !snapshot.loading ? snapshot.activeId : null;
      setActiveDescendant(input, activeId);
      list.setAttribute('aria-busy', String(snapshot.loading));
      list.hidden = !snapshot.open || snapshot.empty;
      const message = snapshot.open
        ? snapshot.loading
          ? 'Loading suggestions…'
          : snapshot.empty
            ? 'No matching owners.'
            : ''
        : '';
      if (status.textContent !== message) status.textContent = message;
      list.replaceChildren(
        ...(snapshot.loading ? [] : snapshot.options).map((option) => {
          const item = button(option.text, () =>
            controller.select(option.id, { reason: 'pointer' }),
          );
          item.id = option.id;
          item.setAttribute('role', 'option');
          item.tabIndex = -1;
          item.addEventListener('mousedown', (event) => event.preventDefault());
          item.dataset.active = String(option.id === activeId);
          item.setAttribute('aria-selected', String(snapshot.selectedValue === option.value));
          item.setAttribute('aria-disabled', String(option.disabled ?? false));
          return item;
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
