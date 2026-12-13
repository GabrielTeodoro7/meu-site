const { test, expect } = require('@playwright/test');

for (const [width, height] of [[320, 640], [1280, 800]]) {
  test('idle game controls do not pulse at '+width+'×'+height, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/#gt-arcade');
    for (const id of ['arcade-start', 'arcade-target', 'memory-start'])
      await expect(page.locator('#'+id)).toHaveCSS('animation-name', 'none', { timeout: 800 });
  });
}
