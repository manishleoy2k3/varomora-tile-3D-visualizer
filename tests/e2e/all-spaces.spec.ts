import { expect, test } from '@playwright/test';

const NEW_SPACES = ['living', 'kitchen', 'elevation', 'bedroom', 'balcony', 'parking'] as const;

test.describe('All 3D Spaces verification', () => {
  for (const space of NEW_SPACES) {
    test(`opens ${space} 3D visualizer and loads all GLB assets without errors`, async ({
      page,
    }) => {
      test.setTimeout(60000);
      const pageErrors: string[] = [];
      const failedRequests: string[] = [];

      page.on('pageerror', (err) => pageErrors.push(err.message));
      page.on('response', (res) => {
        if (res.status() >= 400 && (res.url().includes('/library/') || res.url().includes('/layouts/'))) {
          failedRequests.push(`${res.status()} ${res.url()}`);
        }
      });

      await page.goto('/');
      const card = page.getByTestId(`room-card-${space}`);
      await expect(card).toBeVisible();
      await expect(card).toBeEnabled();
      await card.click();

      const canvasWrap = page.getByTestId('room-viewer-canvas');
      await expect(canvasWrap).toBeVisible({ timeout: 15000 });
      await expect(canvasWrap.locator('canvas')).toBeVisible();
      await expect(page.getByText(/Loading 3D space/)).toBeHidden({ timeout: 25000 });

      expect(failedRequests).toEqual([]);
      expect(pageErrors).toEqual([]);
    });
  }
});
