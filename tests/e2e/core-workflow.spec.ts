import { expect, test } from '@playwright/test';

test('empty app creates a career and persists a squad player', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop');
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Start your first career' }),
  ).toBeVisible();

  await page.getByRole('link', { name: 'Create a career' }).click();
  await page.getByRole('button', { name: 'Create career' }).click();
  const clubName = page.getByLabel('Club name');
  await expect(clubName).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByText('Club name is required.')).toBeVisible();

  await clubName.fill('Playwright Athletic');
  await page.getByLabel('Career display name').fill('E2E Career');
  await page.getByRole('button', { name: 'Create career' }).click();

  await expect(
    page.getByRole('heading', { name: 'The Desk', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText('Playwright Athletic', { exact: true }).first(),
  ).toBeVisible();

  await page.getByRole('link', { name: 'Squad Room' }).click();
  await page.getByRole('link', { name: 'Add player' }).click();
  await page.getByLabel('Player name').fill('Test Keeper');
  await page.getByLabel('Primary position').selectOption('GK');
  await page.getByLabel('OVR').fill('72');
  await page.getByLabel('In-game date').fill('2026-08-01');
  await page.getByRole('button', { name: 'Optional details' }).click();
  await page.getByLabel('Diving').fill('74');
  await page.getByLabel('Reflexes').fill('76');
  await page.getByRole('button', { name: 'Add to squad' }).click();

  await expect(page.getByRole('link', { name: 'Test Keeper' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('link', { name: 'Test Keeper' })).toBeVisible();

  await page
    .getByRole('link', { name: 'Career and season settings' })
    .first()
    .click();
  await page.getByRole('button', { name: 'Archive career' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('Archive E2E Career?')).toBeVisible();
  await dialog.getByRole('button', { name: 'Archive career' }).click();
  await expect(
    page.getByRole('heading', { name: 'Start your first career' }),
  ).toBeVisible();
});

test('core page has no horizontal overflow at a phone viewport', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'phone');
  await page.goto('/');
  const dimensions = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth);
});
