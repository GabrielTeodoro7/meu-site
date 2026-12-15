const { test, expect } = require('@playwright/test');

test('cabine de transmissão é decorativa, estática e exclusiva de telas largas', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const width of [390, 768, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    const stage = page.locator('#aovivo .live-stage');
    await expect(stage).toBeVisible();
    if (width >= 761) {
      await expect.poll(() => stage.evaluate(el => getComputedStyle(el, '::before').backgroundImage)).toContain('data:image/svg+xml');
      expect(await stage.evaluate(el => getComputedStyle(el, '::before').pointerEvents)).toBe('none');
    } else {
      expect(await stage.evaluate(el => getComputedStyle(el, '::before').backgroundImage)).not.toContain('data:image/svg+xml');
    }
    await expect(stage).toHaveCSS('animation-name', 'none');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await expect(stage.getByRole('link', { name: 'Ver vinheta de abertura' })).toBeVisible();
  }
});
