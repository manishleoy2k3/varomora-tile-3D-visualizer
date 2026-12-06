import { expect, test } from '@playwright/test';

test('open bathroom, pick tile, see it applied', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  await page.goto('/');

  // Home screen shows room cards
  const bathroomCard = page.getByTestId('room-card-bathroom');
  await expect(bathroomCard).toBeVisible();
  await bathroomCard.click();

  // 3D room viewer mounts
  await expect(page.getByTestId('room-viewer-canvas')).toBeVisible({ timeout: 15000 });
  await expect(page.getByTestId('active-surface-label')).toContainText('Back Wall');

  // Open Tile Catalogue and apply Nero Marquina to Back Wall
  await page.getByTestId('open-catalogue-btn').click();
  await expect(page.getByTestId('tile-catalogue-modal')).toBeVisible();

  await page.getByTestId('catalogue-search-input').fill('Nero');
  await page.getByTestId('apply-tile-varmora-nero-marquina').click();
  await page.getByTestId('catalogue-done-btn').click();

  await expect(page.getByTestId('tile-catalogue-modal')).toBeHidden();
  await expect(page.getByTestId('active-surface-label')).toContainText('Nero Marquina');

  // Switch to Floor and apply Venezia Terrazzo from quick strip
  await page.getByTestId('surface-pill-floor').click();
  await expect(page.getByTestId('active-surface-label')).toContainText('Floor');

  await page.getByTestId('open-catalogue-btn').click();
  await page.getByTestId('catalogue-search-input').fill('Venezia');
  await page.getByTestId('apply-tile-varmora-terrazzo-cream').click();
  await page.getByTestId('catalogue-done-btn').click();

  await expect(page.getByTestId('active-surface-label')).toContainText('Venezia Terrazzo');

  // Update grout and pattern controls
  await page.getByTestId('pattern-btn-brick').click();
  await page.getByTestId('grout-width-select').selectOption('3');

  expect(pageErrors).toEqual([]);
});
