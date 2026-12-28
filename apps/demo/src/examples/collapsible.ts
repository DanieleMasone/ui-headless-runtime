import { createCollapsible } from 'ui-headless-runtime';
import { createExpandableExample } from './shared/expandable';
import type { ExampleContext, ExampleInstance } from './shared/types';

export default function createCollapsibleExample(context: ExampleContext): ExampleInstance {
  return createExpandableExample(context, 'Advanced settings', createCollapsible);
}
