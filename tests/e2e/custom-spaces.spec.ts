import { expect, test } from '@playwright/test';

test.describe('Create Your Own Spaces — Universal 2D Draft to 3D Designer', () => {
  test('opens 2D Room Drafting Studio, draws custom room, builds 3D space, adds assets & tiles, and shares', async ({
    page,
  }) => {
    test.setTimeout(60000);
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/');

    // 1. Verify Home card renamed and enabled
    const createCard = page.getByTestId('room-card-custom-room');
    await expect(createCard).toBeVisible();
    await expect(createCard).toBeEnabled();
    await expect(createCard).toContainText('Create your own spaces');
    await createCard.click();

    // 2. Step 1: 2D Room Drafting Studio (category-independent)
    await expect(page.getByTestId('room-drafting-studio')).toBeVisible();
    await expect(page.getByTestId('drafting-canvas-svg')).toBeVisible();

    // Test "Draw New Room" freehand polygon drafting on the grid
    await page.getByTestId('draw-new-room-btn').click();
    const canvas = page.getByTestId('drafting-canvas-svg');
    const box = await canvas.boundingBox();
    expect(box).toBeTruthy();
    if (box) {
      await page.mouse.click(box.x + box.width * 0.3, box.y + box.height * 0.3);
      await page.mouse.click(box.x + box.width * 0.7, box.y + box.height * 0.3);
      await page.mouse.click(box.x + box.width * 0.7, box.y + box.height * 0.7);
      await page.mouse.click(box.x + box.width * 0.4, box.y + box.height * 0.7);
    }
    await page.getByTestId('finish-draw-room-btn').click();

    // Add a door & window on the drafted geometry
    await page.getByTestId('add-door-btn').click();
    await page.getByTestId('add-window-btn').click();

    // Build 3D Space from the drafted 2D polygon
    await page.getByTestId('build-3d-space-btn').click();

    // 3. 3D Designer: Verify 3D canvas & 3D Objects browser
    await expect(page.getByTestId('custom-space-editor')).toBeVisible();
    await expect(page.getByTestId('custom-space-canvas').locator('canvas')).toBeVisible({
      timeout: 15000,
    });

    await page.getByTestId('asset-search-input').fill('sofa');
    await expect(page.getByTestId('add-asset-sofa_3seat_grey_01')).toBeVisible({ timeout: 10000 });
    await page.getByTestId('add-asset-sofa_3seat_grey_01').click();
    await expect(page.getByTestId('selected-asset-controls')).toBeVisible();

    // 4. Switch to Tiles tab & Estimator
    await page.getByTestId('wizard-step-3').click();
    await page.getByTestId('surface-pill-floor').click();
    await page.getByTestId('custom-pattern-select').selectOption('herringbone');
    await page.getByTestId('toggle-tile-estimator').click();
    await expect(page.getByTestId('tile-estimator-panel')).toBeVisible();

    // 5. Switch to Render & Share tab, save & verify share link
    await page.getByTestId('wizard-step-5').click();
    await page.getByTestId('lighting-warm_luxury').click();
    await page.getByTestId('custom-project-name').fill('Drafted Custom Space');
    await page.getByTestId('custom-save-btn').click();

    const shareId = await page.evaluate(() => {
      const raw = localStorage.getItem('varmora_custom_spaces_v1');
      if (!raw) return null;
      const arr = JSON.parse(raw);
      return arr[0]?.sharingSettings?.shareId ?? null;
    });
    expect(shareId).toBeTruthy();

    await page.goto(`/#/share/${shareId}`);
    await expect(page.getByTestId('shared-presentation-view')).toBeVisible();
    await expect(page.getByText('Drafted Custom Space')).toBeVisible();

    expect(pageErrors).toEqual([]);
  });
});
