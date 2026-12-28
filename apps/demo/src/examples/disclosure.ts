import { createDisclosure } from 'ui-headless-runtime';
import { createExpandableExample } from './shared/expandable';
import type { ExampleContext, ExampleInstance } from './shared/types';

export default function createDisclosureExample(context: ExampleContext): ExampleInstance {
  return createExpandableExample(context, 'Deployment notes', createDisclosure);
}
