import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { componentCatalog } from '../../metadata/components';
import { selectScenario } from '../demo-helpers';

const analyze = async (page: Page) => {
  const result = await new AxeBuilder({ page }).analyze();
  expect(
    result.violations,
    result.violations.map((violation) => `${violation.id}: ${violation.help}`).join('\n'),
  ).toEqual([]);
};

const expectReasonableHeadingOrder = async (page: Page) => {
  const levels = await page
    .getByRole('main')
    .locator('h1, h2, h3, h4, h5, h6')
    .evaluateAll((headings) =>
      headings
        .filter((heading) => {
          const element = heading as HTMLElement;
          const style = getComputedStyle(element);
          const rect = element.getBoundingClientRect();
          return style.display !== 'none' && style.visibility !== 'hidden' && rect.height > 0;
        })
        .map((heading) => Number(heading.tagName.slice(1))),
    );
  expect(levels.length).toBeGreaterThan(0);
  expect(levels[0]).toBe(1);
  for (let index = 1; index < levels.length; index += 1) {
    expect(
      levels[index],
      `Heading level ${levels[index]} follows level ${levels[index - 1]}.`,
    ).toBeLessThanOrEqual((levels[index - 1] ?? 1) + 1);
  }
};

const expectDocumentationPagesAccessible = async (
  page: Page,
  routes: readonly string[],
): Promise<void> => {
  for (const route of routes) {
    await page.goto(`./${route}`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expectReasonableHeadingOrder(page);
    await analyze(page);
  }
};

const interact = async (page: Page, id: string) => {
  const live = page.locator('.example-mount');
  if (id === 'tooltip') {
    await live.getByRole('button', { name: 'Inspect deployment status' }).focus();
  } else if (id === 'combobox') {
    await live.getByRole('combobox', { name: 'Assign owner' }).fill('Ada');
  } else if (id === 'tabs') {
    await live.getByRole('tab', { name: 'Members' }).click();
  } else if (id === 'context-menu') {
    await live.getByRole('button', { name: 'Right-click project' }).click({ button: 'right' });
  } else if (id === 'listbox') {
    await live.getByRole('option', { name: 'Rome' }).click();
  } else if (id === 'tree-view') {
    await live.getByRole('treeitem', { name: 'workspace' }).click();
  } else {
    const buttons = live.getByRole('button');
    if ((await buttons.count()) > 0) await buttons.nth(0).click();
  }
};

test('home exposes landmarks, logical headings, keyboard focus, and a working skip link', async ({
  page,
}) => {
  await page.goto('./#/');
  await analyze(page);
  await expect(page.getByRole('banner')).toBeVisible();
  await expect(page.getByRole('main')).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Documentation' })).toBeVisible();
  await expect(page.getByRole('contentinfo')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  await expectReasonableHeadingOrder(page);
  const skipLink = page.getByRole('link', { name: 'Skip to content' });
  await expect(skipLink).toHaveAttribute('href', '#main');
  await page.keyboard.press('Tab');
  await expect(skipLink).toBeFocused();
  const focusIndicator = await skipLink.evaluate((element) => {
    const style = getComputedStyle(element);
    return { style: style.outlineStyle, width: Number.parseFloat(style.outlineWidth) };
  });
  expect(focusIndicator.style).not.toBe('none');
  expect(focusIndicator.width).toBeGreaterThanOrEqual(2);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Behavior infrastructure');

  await page.getByLabel('Theme').selectOption('dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  // Wait for the theme's visual transitions to complete before checking the final color contrast.
  await page.evaluate(async () => {
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => resolve());
    });

    const runningAnimations = document
      .getAnimations()
      .filter((animation) => animation.playState === 'running');

    await Promise.all(runningAnimations.map((animation) => animation.finished));
  });

  await analyze(page);

  const search = page.getByRole('button', { name: 'Search site' });
  await search.focus();
  await expect(search).toBeFocused();
  const overview = page
    .getByRole('navigation', { name: 'Documentation' })
    .getByRole('link', { name: 'Overview' });
  await overview.focus();
  await expect(overview).toBeFocused();
  const repository = page.getByRole('contentinfo').getByRole('link', { name: 'GitHub' });
  await repository.focus();
  await expect(repository).toBeFocused();
});

test('mobile navigation and command search active states pass axe', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('./#/');
  const targetSizes = await page.locator('.topbar button, .topbar select').evaluateAll((elements) =>
    elements.map((element) => {
      const rect = element.getBoundingClientRect();
      return { height: rect.height, width: rect.width };
    }),
  );
  for (const size of targetSizes) {
    expect(size.width).toBeGreaterThanOrEqual(24);
    expect(size.height).toBeGreaterThanOrEqual(24);
  }
  const navigationTrigger = page.locator('.mobile-menu');
  await navigationTrigger.click();
  await expect(page.getByRole('dialog', { name: 'Site navigation' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Close navigation' })).toBeFocused();
  await analyze(page);
  await page.keyboard.press('Escape');
  await expect(navigationTrigger).toBeFocused();

  const searchTrigger = page.locator('.search-trigger');
  await searchTrigger.click();
  const searchDialog = page.getByRole('dialog', { name: 'Site search' });
  await expect(searchDialog).toBeVisible();
  await expect(page.getByLabel('Search components and docs')).toBeFocused();
  await expect(page.getByRole('listbox', { name: 'Search results' })).toBeVisible();
  await expect(searchDialog.getByRole('button', { name: 'Close search' })).toBeVisible();
  await analyze(page);
  await searchDialog.getByRole('button', { name: 'Close search' }).click();
  await expect(searchTrigger).toBeFocused();
});

test('generated documentation critical pages pass axe with coherent headings', async ({ page }) => {
  await expectDocumentationPagesAccessible(page, [
    'docs/',
    'docs/guide/',
    'docs/guide/getting-started.html',
    'docs/guide/accessibility.html',
    'docs/guide/consumer-examples.html',
    'docs/404.html',
    'docs/components/dialog.html',
    'docs/architecture/overview.html',
    'docs/accessibility/demo-conformance.html',
  ]);
});

for (const frameworkPage of [
  { name: 'Framework landing', route: 'docs/guide/framework-integration.html' },
  { name: 'React', route: 'docs/guide/frameworks/react.html' },
  { name: 'Vue', route: 'docs/guide/frameworks/vue.html' },
  { name: 'Angular', route: 'docs/guide/frameworks/angular.html' },
]) {
  test(`${frameworkPage.name} integration documentation passes axe with coherent headings`, async ({
    page,
  }) => {
    await expectDocumentationPagesAccessible(page, [frameworkPage.route]);
  });
}

test('generated documentation mobile navigation is named and operable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('./docs/');

  const navigation = page.locator('button.VPNavBarHamburger');

  await expect(navigation).toHaveAccessibleName('Menu');
  await expect(navigation).toHaveAttribute('aria-expanded', 'false');

  await navigation.click();
  await expect(navigation).toHaveAttribute('aria-expanded', 'true');

  const navigationScreen = page.locator('#VPNavScreen');
  await expect(navigationScreen).toBeVisible();

  const userGuide = navigationScreen.getByRole('link', {
    name: 'User Guide',
    exact: true,
  });

  await userGuide.focus();
  await expect(userGuide).toBeFocused();

  await analyze(page);

  await userGuide.click();

  await expect(page).toHaveURL(/\/docs\/guide\/$/u);
  await expect(page.getByRole('heading', { level: 1, name: 'User Guide' })).toBeVisible();
});

test('demo and documentation withstand WCAG text spacing and user display preferences', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  for (const route of ['./#/components/dialog', './docs/guide/accessibility.html']) {
    await page.goto(route);
    await page.addStyleTag({
      content: `
        body, p, li, dd, dt, a, button, input, select {
          line-height: 1.5 !important;
          letter-spacing: 0.12em !important;
          word-spacing: 0.16em !important;
        }
        p { margin-block-end: 2em !important; }
      `,
    });
    const dimensions = await page.evaluate(() => ({
      innerWidth: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    expect(dimensions.scrollWidth, route).toBeLessThanOrEqual(dimensions.innerWidth);
  }

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#/');
  const transitionMilliseconds = await page
    .getByRole('button', { name: 'Search site' })
    .evaluate((element) =>
      getComputedStyle(element)
        .transitionDuration.split(',')
        .map((value) => value.trim())
        .map((value) =>
          value.endsWith('ms') ? Number.parseFloat(value) : Number.parseFloat(value) * 1000,
        ),
    );
  expect(Math.max(...transitionMilliseconds)).toBeLessThanOrEqual(1);

  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  const search = page.getByRole('button', { name: 'Search site' });
  await search.focus();
  const forcedColorsOutline = await search.evaluate((element) => {
    const style = getComputedStyle(element);
    return { style: style.outlineStyle, width: Number.parseFloat(style.outlineWidth) };
  });
  expect(forcedColorsOutline.style).not.toBe('none');
  expect(forcedColorsOutline.width).toBeGreaterThanOrEqual(2);
});

for (const component of componentCatalog) {
  test(`${component.name} initial and interactive states pass axe`, async ({ page }) => {
    await page.goto(`./#${component.route}`);
    await expect(page.locator('.lab-status')).toContainText('Scenario changed');
    await analyze(page);
    await interact(page, component.id);
    await analyze(page);
  });
}

test('Dialog traps focus, Escape closes, and trigger focus is restored', async ({ page }) => {
  await page.goto('./#/components/dialog');
  const trigger = page.getByRole('button', { name: 'Open dialog' });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Account confirmation' });
  await expect(dialog).toBeVisible();
  await expect(page.getByRole('button', { name: 'Close dialog' })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(page.getByRole('button', { name: 'Close dialog' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('Tabs and Listbox implement manual keyboard contracts', async ({ page }) => {
  await page.goto('./#/components/tabs');
  const activity = page.getByRole('tab', { name: 'Activity' });
  await activity.focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Members' })).toBeFocused();
  await page.keyboard.press('Home');
  await expect(activity).toBeFocused();

  await page.goto('./#/components/listbox');
  const listbox = page.getByRole('listbox');
  await listbox.focus();
  await expect(listbox).toBeFocused();
  await page.keyboard.press('End');
  await expect(listbox).toHaveAttribute('aria-activedescendant', 'oslo');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('option', { name: 'Oslo' })).toHaveAttribute('aria-selected', 'true');
});

test('Disabled composite items are exposed and skipped by keyboard navigation', async ({
  page,
}) => {
  await page.goto('./#/components/listbox');
  await page.getByLabel('Scenario').selectOption('disabled');
  const listbox = page.getByRole('listbox', { name: 'Deployment region' });
  const berlin = page.getByRole('option', { name: 'Berlin' });
  await expect(berlin).toHaveAttribute('aria-disabled', 'true');
  await listbox.focus();
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowDown');
  await expect(listbox).toHaveAttribute('aria-activedescendant', 'oslo');
});

test('nested modal and submenu expose active relationships and restore focus', async ({ page }) => {
  await page.goto('./#/components/dialog');
  await selectScenario(page, 'nested');
  await page.getByRole('button', { name: 'Open dialog' }).click();
  const opener = page.getByRole('button', { name: 'Open nested dialog' });
  await opener.click();
  const nested = page.getByRole('dialog', { name: 'Nested confirmation' });
  await expect(nested.getByRole('button', { name: 'Close nested dialog' })).toBeFocused();
  await analyze(page);
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Open dialog' })).toBeFocused();

  await page.goto('./#/components/dropdown-menu');
  await selectScenario(page, 'submenu');
  await page.getByRole('button', { name: 'Open actions' }).click();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowRight');
  const submenu = page.getByRole('menu', { name: 'Duplicate actions' });
  await expect(submenu.getByRole('menuitem', { name: 'Duplicate in this project' })).toBeFocused();
  await analyze(page);
  await page.keyboard.press('ArrowLeft');
  await expect(submenu).toBeHidden();
  await expect(page.getByRole('menuitem', { name: 'Duplicate', exact: true })).toBeFocused();
});

test('combobox exposes loading, results and empty states without committing IME input', async ({
  page,
}) => {
  const start = Date.now();
  await page.clock.install({ time: start });
  await page.goto('./#/components/combobox');
  await selectScenario(page, 'async');
  const input = page.getByRole('combobox', { name: 'Assign owner' });
  await expect(input).toHaveAttribute('aria-autocomplete', 'list');
  await input.focus();
  await input.evaluate((field: HTMLInputElement) => {
    field.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    field.value = 'Ada Lovelace';
    field.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }));
    field.dispatchEvent(
      new KeyboardEvent('keydown', { bubbles: true, key: 'Enter', isComposing: true }),
    );
  });
  await expect(input).toHaveValue('Ada Lovelace');
  await expect(input).toHaveAttribute('aria-expanded', 'false');
  // Freeze only the async transition, after initialization and focus have completed.
  await page.clock.pauseAt(start + 60_000);
  await input.dispatchEvent('compositionend', { data: 'Ada Lovelace' });
  const status = page.locator('.example-stage').getByRole('status');
  await expect(status).toHaveText('Loading suggestions…');
  await expect(page.getByRole('listbox', { name: 'Owner suggestions' })).toHaveAttribute(
    'aria-busy',
    'true',
  );
  await expect(input).not.toHaveAttribute('aria-activedescendant');
  await input.press('Enter');
  await expect(input).toHaveValue('Ada Lovelace');
  await page.clock.runFor(20);
  await page.clock.resume();
  const result = page.getByRole('option', { name: 'Ada Lovelace (remote)' });
  await expect(result).toBeVisible();
  await expect(input).toHaveAttribute('aria-activedescendant', 'remote-owner');
  await analyze(page);
  await result.click();
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('Ada Lovelace (remote)');
  await expect(input).not.toHaveAttribute('aria-activedescendant');

  await input.fill('Grace Hopper');
  await expect(page.getByRole('option', { name: 'Grace Hopper (remote)' })).toBeVisible();
  await input.press('Enter');
  await expect(input).toHaveValue('Grace Hopper (remote)');
  await expect(input).toBeFocused();
  await expect(input).toHaveAttribute('aria-expanded', 'false');
  await expect(input).not.toHaveAttribute('aria-activedescendant');

  await selectScenario(page, 'empty');
  await input.fill('Unavailable');
  await expect(status).toHaveText('No matching owners.');
  await expect(input).not.toHaveAttribute('aria-activedescendant');
  await analyze(page);
});

test.describe('touch interaction', () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 568 } });

  test('a tap opens navigation and exposes the tooltip without hover', async ({ page }) => {
    await page.goto('./#/components/tooltip');
    await page.getByRole('button', { name: 'Open navigation' }).tap();
    const navigation = page.getByRole('dialog', { name: 'Site navigation' });
    await expect(navigation).toBeVisible();
    await navigation.getByRole('button', { name: 'Close navigation' }).tap();
    await expect(navigation).toBeHidden();
    const trigger = page.getByRole('button', { name: 'Inspect deployment status' });
    await trigger.tap();
    await expect(page.getByRole('tooltip')).toBeVisible();
    await expect(trigger).toHaveAccessibleDescription('Last successful deployment: 14 minutes ago');
    await page.getByLabel('Scenario').tap();
    await expect(page.getByRole('tooltip')).toBeHidden();
  });
});

test('toast focus and announcement nodes survive pause and queue promotion', async ({ page }) => {
  await page.goto('./#/components/toast');
  const stage = page.locator('.example-stage');
  await stage.getByRole('button', { name: 'Create priority queue' }).click();
  const alert = stage.getByRole('alert');
  const status = stage.getByRole('status');
  await expect(alert).toHaveText('Deployment failed');
  await expect(status).toHaveText('Review requested');
  const dismiss = stage.getByRole('button', { name: 'Dismiss Deployment failed' });
  const original = await dismiss.elementHandle();
  if (!original) throw new Error('Missing dismiss button');
  await dismiss.focus();
  await expect(dismiss).toBeFocused();
  await expect(status).toHaveText('Review requested');
  await expect(alert).toHaveText('Deployment failed');
  expect(await original.evaluate((node) => node.isConnected)).toBe(true);
  await analyze(page);
  await page.keyboard.press('Enter');
  await expect(stage.getByRole('button', { name: 'Dismiss Review requested' })).toBeFocused();
  await expect(status).toHaveText('Background sync');
  await expect(stage.getByRole('button', { name: 'Dismiss Background sync' })).toBeVisible();
});

test('generated API and coverage pages support keyboard navigation and named controls', async ({
  page,
}) => {
  await expectDocumentationPagesAccessible(page, [
    'api/',
    'api/functions/createDialog.html',
    'coverage/',
    'coverage/components/tooltip.ts.html',
  ]);
  await page.goto('./api/functions/createDialog.html');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to API content' });
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Search the docs' })).toBeFocused();
  await page.keyboard.press('Escape');
  await page.goto('./coverage/');
  const filter = page.getByRole('searchbox', { name: 'Filter:' });
  await filter.fill('components');
  await expect(page.getByRole('row')).toHaveCount(2);
  await filter.fill('');
  const sort = page.getByRole('button', { name: 'Lines', exact: true });
  await sort.focus();
  await page.keyboard.press('Enter');
  const column = page.getByRole('columnheader', { name: 'Lines', exact: true });
  await expect(column).toHaveAttribute('aria-sort', 'descending');
  await page.keyboard.press('Space');
  await expect(column).toHaveAttribute('aria-sort', 'ascending');
});

test('dark API pages distinguish inline links at narrow widths', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ colorScheme: 'dark' });
  await expectDocumentationPagesAccessible(page, ['api/', 'api/functions/createDialog.html']);
  await expect(page.getByRole('link', { name: 'TypeDoc', exact: true })).toHaveCSS(
    'text-decoration-line',
    'underline',
  );
});

test('system themes match explicit themes and control boundaries contrast with adjacent surfaces', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./#/components/combobox');
  const theme = page.getByLabel('Theme');
  const controls = page.locator(
    '.search-trigger, .theme-control select, .scenario-select, .example-stage input',
  );
  await expect(controls).toHaveCount(4);
  const measure = () =>
    controls.evaluateAll((elements) => {
      const luminance = (color: string) => {
        const channels = (color.match(/\d+/gu) ?? []).slice(0, 3).map((part) => {
          const value = Number(part) / 255;
          return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
        });
        const [red, green, blue] = channels;
        if (red === undefined || green === undefined || blue === undefined) {
          throw new Error(`Expected a computed RGB color, received ${color}`);
        }
        return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
      };
      const contrast = (a: string, b: string) => {
        const values = [luminance(a), luminance(b)];
        return (Math.max(...values) + 0.05) / (Math.min(...values) + 0.05);
      };
      const probe = document.createElement('span');
      document.body.append(probe);
      const tokens = [
        'text',
        'text-muted',
        'surface',
        'surface-subtle',
        'border-strong',
        'accent',
        'focus',
        'success',
        'warning',
        'danger',
      ] as const;
      const colors = Object.fromEntries(
        tokens.map((token) => {
          probe.style.color = 'var(--' + token + ')';
          return [token, getComputedStyle(probe).color];
        }),
      );
      const focus = colors.focus;
      if (!focus) throw new Error('Missing focus color');
      probe.remove();
      const boundaries = elements.map((control) => {
        const style = getComputedStyle(control);
        let parent = control.parentElement;
        if (!parent) throw new Error('Missing adjacent control surface');
        while (
          getComputedStyle(parent).backgroundColor === 'rgba(0, 0, 0, 0)' &&
          parent.parentElement
        )
          parent = parent.parentElement;
        const outside = getComputedStyle(parent).backgroundColor;
        return {
          outside: contrast(style.borderColor, outside),
          inside: contrast(style.borderColor, style.backgroundColor),
          focus: contrast(focus, outside),
        };
      });
      return { colors, boundaries };
    });
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await theme.selectOption(scheme);
    const explicit = await measure();
    await theme.selectOption('system');
    expect(await measure()).toEqual(explicit);
    for (const boundary of explicit.boundaries) {
      expect(boundary.inside).toBeGreaterThanOrEqual(3);
      expect(boundary.outside).toBeGreaterThanOrEqual(3);
      expect(boundary.focus).toBeGreaterThanOrEqual(3);
    }
    await analyze(page);
  }
  await page.emulateMedia({ contrast: 'more' });
  await expect(page.getByRole('combobox', { name: 'Assign owner' })).toHaveCSS(
    'border-top-width',
    '2px',
  );
});
