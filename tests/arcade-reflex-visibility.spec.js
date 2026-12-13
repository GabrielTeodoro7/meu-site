const { test, expect } = require('@playwright/test');

for (const [width, height] of [[320, 480], [320, 640], [780, 290]]) {
  test('the round keeps its focused control visible at '+width+'×'+height, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/#gt-arcade');
    const start = page.locator('#arcade-start');
    const target = page.locator('#arcade-target');
    await start.click();
    await expect(target).toBeFocused();
    await expect(target).toBeInViewport({ ratio: 0.98, timeout: 900 });
    await page.keyboard.press('Escape');
    await expect(start).toBeFocused();
    await expect(start).toBeInViewport({ ratio: 0.98, timeout: 900 });
  });
}
