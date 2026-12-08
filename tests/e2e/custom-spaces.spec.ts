import { expect, test } from '@playwright/test';

test.describe('Create Your Own Spaces — End-to-End', () => {
  test('renames Home card to "Create your own spaces" and completes full 5-step workflow', async ({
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

    // 2. Step 1: Space Selection (verify all 10 categories exist)
    await expect(page.getByTestId('custom-spaces-step-1')).toBeVisible();
    for (const cat of [
      'bathroom',
      'bedroom',
      'living',
      'kitchen',
      'elevation',
      'parking',
      'balcony',
      'corridor',
      'office',
      'custom',
    ]) {
      await expect(page.getByTestId(`select-space-${cat}`)).toBeVisible();
    }

    await page.getByTestId('select-space-living').click();

    // 3. Step 2: Dimension Wizard + Live 2D Floor Plan + 3D Canvas
    await expect(page.getByTestId('custom-space-editor')).toBeVisible();
    await expect(page.getByTestId('custom-space-canvas').locator('canvas')).toBeVisible({
      timeout: 15000,
    });
    await expect(page.getByTestId('floor-plan-2d-svg')).toBeVisible();

    // Switch unit to Metres & change width
    await page.getByTestId('unit-m').click();
    const widthInput = page.getByTestId('input-room-width');
    await widthInput.fill('5');

    // Open Advanced geometry, switch to L-Shape, add door & window
    await page.getByTestId('toggle-advanced-geometry').click();
    await page.getByTestId('shape-l_shape').click();
    await page.getByTestId('add-door-btn').click();
    await page.getByTestId('add-window-btn').click();

    // 4. Step 3: Tile Design Engine & Estimator
    await page.getByTestId('wizard-next-btn').click();
    await expect(page.getByTestId('custom-tile-search')).toBeVisible();
    await page.getByTestId('surface-pill-floor').click();
    await page.getByTestId('custom-pattern-select').selectOption('herringbone');
    await page.getByTestId('toggle-tile-estimator').click();
    await expect(page.getByTestId('tile-estimator-panel')).toBeVisible();

    // 5. Step 4: 3D Asset Browser & Placement
    await page.getByTestId('wizard-next-btn').click();
    await expect(page.getByTestId('asset-search-input')).toBeVisible();
    await page.getByTestId('asset-search-input').fill('sofa');
    await expect(page.getByTestId('add-asset-sofa_3seat_grey_01')).toBeVisible({ timeout: 10000 });
    await page.getByTestId('apply-recommended-assets').click();
    await expect(page.getByTestId('selected-asset-controls')).toBeVisible();

    // 6. Step 5: Lighting, Camera, Save & Customer Share Link
    await page.getByTestId('wizard-next-btn').click();
    await page.getByTestId('lighting-warm_luxury').click();
    await page.getByTestId('camera-360').click();
    await page.getByTestId('custom-project-name').fill('E2E Custom Living');
    await page.getByTestId('custom-save-btn').click();

    // Verify saved project appears in localStorage and opens via share link
    const shareUrl = await page.evaluate(() => {
      const raw = localStorage.getItem('varmora_custom_spaces_v1');
      if (!raw) return null;
      const arr = JSON.parse(raw);
      return arr[0]?.sharingSettings?.shareId ?? null;
    });
    expect(shareUrl).toBeTruthy();

    await page.goto(`/#/share/${shareUrl}`);
    await expect(page.getByTestId('shared-presentation-view')).toBeVisible();
    await expect(page.getByText('E2E Custom Living')).toBeVisible();

    expect(pageErrors).toEqual([]);
  });
});
