import { expect, type Page } from '@playwright/test';

export const selectScenario = async (page: Page, scenario: string) => {
  await page.getByLabel('Scenario').selectOption(scenario);
  await expect(page.locator('.example-stage')).toHaveAttribute('data-scenario', scenario);
  await expect(page.locator('.lab-status')).toContainText('Scenario changed');
};
