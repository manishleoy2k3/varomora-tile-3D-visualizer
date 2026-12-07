import { expect, test } from '@playwright/test';

test.describe('Phase 1 verification', () => {
  test('open bathroom, orbit, swap wall & floor tiles, check grout, patterns, and catalogue filters', async ({
    page,
  }) => {
    test.setTimeout(60000);
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/');

    // 1. Open bathroom
    const bathroomCard = page.getByTestId('room-card-bathroom');
    await expect(bathroomCard).toBeVisible();
    await bathroomCard.click();

    const canvasWrap = page.getByTestId('room-viewer-canvas');
    await expect(canvasWrap).toBeVisible({ timeout: 15000 });
    const canvas = canvasWrap.locator('canvas');
    await expect(canvas).toBeVisible();

    // Wait for initial GLB fixtures to finish loading
    await expect(page.getByText(/Loading bathroom fixtures/)).toBeHidden({ timeout: 15000 });

    // 2. Orbit the 3D bathroom
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      const cx = box.x + box.width / 2;
      const cy = box.y + box.height / 2;
      await page.mouse.move(cx, cy);
      await page.mouse.down();
      await page.mouse.move(cx - 120, cy + 30, { steps: 8 });
      await page.mouse.up();
    }

    // 3. Click Edit Tiles, tap the Back Wall edit icon, test search, size/finish/company filters, Add, Apply, Done
    await page.getByTestId('toggle-edit-tiles-btn').click();
    await page.getByTestId('edit-surface-wall_back').click();
    await expect(page.getByTestId('tile-catalogue-modal')).toBeVisible();

    await page.getByLabel('Filter by size').selectOption('600x600');
    await page.getByLabel('Filter by finish').selectOption('matt');
    await page.getByLabel('Filter by company').selectOption('Varmora Prime');

    await expect(page.getByTestId('catalogue-tile-varmora-terrazzo-cream')).toBeVisible();
    await expect(page.getByTestId('catalogue-tile-varmora-terrazzo-charcoal')).toBeVisible();

    await page.getByTestId('add-tile-varmora-terrazzo-charcoal').click();

    await page.getByLabel('Filter by size').selectOption('all');
    await page.getByLabel('Filter by finish').selectOption('all');
    await page.getByLabel('Filter by company').selectOption('all');
    await page.getByTestId('catalogue-search-input').fill('Nero');
    await page.getByTestId('apply-tile-varmora-nero-marquina').click();
    await page.getByTestId('catalogue-done-btn').click();

    await expect(page.getByTestId('tile-catalogue-modal')).toBeHidden();
    await expect(page.getByTestId('active-surface-label')).toContainText('Nero Marquina');

    // 4. Click Edit Tiles, tap Floor edit icon, and apply Terrazzo Grafite from Catalogue
    await page.getByTestId('toggle-edit-tiles-btn').click();
    await page.getByTestId('edit-surface-floor').click();
    await expect(page.getByTestId('tile-catalogue-modal')).toBeVisible();
    await page.getByTestId('catalogue-search-input').fill('Terrazzo');
    await page.getByTestId('apply-tile-varmora-terrazzo-charcoal').click();
    await page.getByTestId('catalogue-done-btn').click();
    await expect(page.getByTestId('active-surface-label')).toContainText('Floor');
    await expect(page.getByTestId('active-surface-label')).toContainText('Terrazzo Grafite');

    // 5. Open Grout & Pattern dropdown and check all three patterns & grout controls
    await page.getByTestId('toggle-style-dropdown').click();
    await page.getByTestId('pattern-btn-straight').click();
    await page.getByTestId('pattern-btn-brick').click();
    await page.getByTestId('pattern-btn-diagonal').click();

    await page.getByTestId('grout-width-select').selectOption('5');
    await page.getByLabel('Grout colour Charcoal').click();
    await page.getByLabel('Grout colour Pure White').click();
    await page.getByTestId('grout-width-select').selectOption('2');

    expect(pageErrors).toEqual([]);
  });

  test('switch bathroom layout, play video, auto-save and delete in Projects', async ({ page }) => {
    test.setTimeout(60000);
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/');
    await page.getByTestId('room-card-bathroom').click();
    await expect(page.getByText(/Loading bathroom fixtures/)).toBeHidden({ timeout: 20000 });

    // Switch Bathroom layout via Layouts dropdown (downloads bathroom_02.json + openings GLBs)
    await page.getByTestId('toggle-layouts-dropdown').click();
    await page.getByTestId('layout-option-bathroom_02').click();
    await expect(page.getByText(/Loading bathroom fixtures/)).toBeHidden({ timeout: 20000 });

    // Test Play Video fly-through toggle & Save -> Projects -> Delete
    await page.getByTestId('play-video-btn').click();
    await expect(page.getByTestId('play-video-btn')).toContainText('Stop');
    await page.getByTestId('play-video-btn').click();
    await expect(page.getByTestId('play-video-btn')).toContainText('Play video');

    await page.getByTestId('save-project-btn').click();
    await expect(page.getByTestId('save-project-btn')).toContainText('Saved');

    await page.getByTestId('back-to-home-btn').click();
    await page.getByRole('button', { name: 'Projects' }).click();
    await expect(page.getByText('Walk-in Rain Shower #1')).toBeVisible();

    // Delete the saved project using the delete icon button
    await page.getByRole('button', { name: /Delete Walk-in Rain Shower #1/i }).click();
    await expect(page.getByText('No saved projects yet')).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test('mobile viewport keeps 3D canvas maximized with collapsed dropdowns', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    await expect(page.getByRole('navigation', { name: 'Primary navigation' })).toBeVisible();
    await page.getByTestId('room-card-bathroom').click();
    const canvasWrap = page.getByTestId('room-viewer-canvas');
    await expect(canvasWrap).toBeVisible({ timeout: 15000 });

    // Verify 3D canvas occupies at least 80% of mobile viewport height
    const box = await canvasWrap.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      expect(box.height).toBeGreaterThan(680);
    }

    await expect(page.getByTestId('toggle-surface-dropdown')).toBeVisible();
    await expect(page.getByTestId('toggle-tiles-dropdown')).toBeVisible();
    await expect(page.getByTestId('toggle-style-dropdown')).toBeVisible();
  });
});
