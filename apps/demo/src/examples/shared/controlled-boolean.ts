export function controlledBoolean(scenario: string) {
  if (scenario !== 'controlled') return {};
  let value = false;
  let notify: (() => void) | undefined;
  return {
    getValue: () => value,
    onValueChange(next: boolean) {
      value = next;
      notify?.();
    },
    subscribeValue(listener: () => void) {
      notify = listener;
      return () => {
        if (notify === listener) notify = undefined;
      };
    },
  };
}
