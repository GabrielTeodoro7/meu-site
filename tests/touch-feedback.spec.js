const { test, expect } = require('@playwright/test');

test('mobile touch feedback stays on all Creator sections and respects reduced motion', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  try {
    const page = await context.newPage();
    await page.goto('/');
    await page.locator('.creator-filters .btn').first().waitFor();
    for (const selector of ['.creator-header .btn', '.hero-actions .btn', '.creator-controls .btn',
      '#live-links .btn', '.creator-filters .btn', '.creator-community .btn', '.arcade-info .btn',
      '.memory-actions .btn', '.arcade-arena .arcade-target']) {
      const style = await page.locator(selector).first().evaluate(el => {
        const { webkitTapHighlightColor, transitionDuration } = getComputedStyle(el);
        return { webkitTapHighlightColor, transitionDuration };
      });
      expect(style.webkitTapHighlightColor, selector).toBe('rgba(0, 0, 0, 0)');
      expect(style.transitionDuration, selector).toBe('0s');
    }
  } finally { await context.close(); }
});

test('the wide-screen motion sheet does not load for phones before resizing', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const sheet = page.locator('link[href^="desktop-motion.css"]');
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(sheet).toHaveCount(0);
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(sheet).toHaveCount(1);
  await expect.poll(() => sheet.evaluate(link => Boolean(link.sheet))).toBe(true);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(page.locator('.lifestyle-grid .life-card').first()).toHaveCSS('animation-name', 'r43-enter');
  await expect(page.locator('.arcade-arena')).toHaveCSS('animation-name', 'r43-enter');
  await expect(page.locator('#gt-memory .memory-actions')).toHaveCSS('animation-name', 'r43-enter');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('.arcade-arena')).toHaveCSS('animation-name', 'none');
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.arcade-arena')).toHaveCSS('animation-name', 'none');
  await expect(page.locator('.creator-hero-copy')).toHaveCSS('animation-name', 'none');
});
